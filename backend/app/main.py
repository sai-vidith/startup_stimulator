import enum
import os
import json
import socketio
from datetime import datetime, timedelta
from typing import Optional, List
from fastapi import FastAPI, Depends, HTTPException, status, Body
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel, EmailStr

from .database import engine, Base, get_db
from .models import (
    EventPhase, UserRole, EmployeeTier, GameConfig, User, Company,
    CompanyMember, Resource, TradeOffer, TradeOfferItem, AuctionItem,
    PitchScore, AuditLog, Announcement, CompanySnapshot
)
from .auth import (
    get_password_hash, verify_password, create_access_token,
    get_current_user, require_admin, require_judge, require_ceo,
    require_admin_or_judge
)
from .socket_manager import (
    sio, broadcast_phase_change, broadcast_breaking_news,
    broadcast_leaderboard_update, broadcast_auction_bid, broadcast_auction_ended,
    send_company_update, send_hiring_update, send_trade_offer_received,
    send_trade_offer_status
)

# Initialize Database
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Runway Startup Simulation API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Pydantic Schemas ---
class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str
    skills: dict  # {"AI/ML": 4, "Backend": 3, ...}
    tier: EmployeeTier = EmployeeTier.JUNIOR

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class CompanyCreate(BaseModel):
    name: str
    tagline: str
    logo_id: str

class QuizSubmit(BaseModel):
    answers: dict  # {"q1": "A", "q2": "C", ...}

class BidSubmit(BaseModel):
    bid_amount: int

class TradeRequestCreate(BaseModel):
    receiver_company_id: int
    coins_offer: int
    coins_request: int
    give_resource_ids: List[int]
    take_resource_ids: List[int]

class ScoreSubmit(BaseModel):
    company_id: int
    innovation: int
    feasibility: int
    scalability: int
    presentation: int
    strategy: int

# --- Helper Functions ---
def log_audit(db: Session, actor_id: Optional[int], action_type: str, target_type: Optional[str], target_id: Optional[int], payload: dict):
    log = AuditLog(
        actor_user_id=actor_id,
        action_type=action_type,
        target_type=target_type,
        target_id=target_id,
        payload_json=json.dumps(payload),
        timestamp=datetime.utcnow()
    )
    db.add(log)
    db.commit()

def update_company_scores_and_valuation(db: Session, company_id: int):
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        return None
    
    # Calculate resource score impacts
    resources = db.query(Resource).filter(Resource.owner_company_id == company_id).all()
    tech_bonus = sum(r.effect_amount for r in resources if r.effect_type == "TECHNICAL")
    market_bonus = sum(r.effect_amount for r in resources if r.effect_type == "MARKET")
    innov_bonus = sum(r.effect_amount for r in resources if r.effect_type == "INNOVATION")
    pitch_bonus = sum(r.effect_amount for r in resources if r.effect_type == "PITCH")
    
    resource_value_sum = sum(r.value for r in resources)
    
    # Pitch Scores from Judges
    scores = db.query(PitchScore).filter(PitchScore.company_id == company_id).all()
    if scores:
        total_judges = len(scores)
        avg_innov = sum(s.innovation for s in scores) / total_judges
        avg_feas = sum(s.feasibility for s in scores) / total_judges
        avg_scale = sum(s.scalability for s in scores) / total_judges
        avg_pres = sum(s.presentation for s in scores) / total_judges
        avg_strat = sum(s.strategy for s in scores) / total_judges
        base_pitch = (avg_innov + avg_feas + avg_scale + avg_pres + avg_strat) / 5  # 0-10 scale
    else:
        base_pitch = 0
        
    company.innovation_score = innov_bonus
    company.market_score = market_bonus
    company.technical_score = tech_bonus
    company.pitch_score = int(base_pitch + pitch_bonus)
    
    # Valuation Formula: coins + resource_value + innov*10 + market*10 + tech*10 + pitch*20
    company.valuation = (
        company.coins +
        resource_value_sum +
        (company.innovation_score * 10) +
        (company.market_score * 10) +
        (company.technical_score * 10) +
        (company.pitch_score * 20)
    )
    
    db.commit()
    return company

def get_current_phase_config(db: Session):
    config = db.query(GameConfig).first()
    if not config:
        config = GameConfig(
            current_phase=EventPhase.REGISTRATION,
            phase_start_time=datetime.utcnow(),
            phase_end_time=datetime.utcnow() + timedelta(minutes=20),
            is_paused=False,
            is_frozen=False
        )
        db.add(config)
        db.commit()
    return config

# Get dynamic leaderboard data
def get_leaderboard_data(db: Session):
    companies = db.query(Company).order_by(Company.valuation.desc()).all()
    board = []
    for c in companies:
        ceo_member = db.query(CompanyMember).filter(CompanyMember.company_id == c.id, CompanyMember.role == "CEO").first()
        ceo_name = ceo_member.user.name if ceo_member else "N/A"
        board.append({
            "id": c.id,
            "name": c.name,
            "tagline": c.tagline,
            "logo_id": c.logo_id,
            "coins": c.coins,
            "valuation": c.valuation,
            "ceo": ceo_name,
            "innovation": c.innovation_score,
            "market": c.market_score,
            "technical": c.technical_score,
            "pitch": c.pitch_score,
            "members_count": db.query(CompanyMember).filter(CompanyMember.company_id == c.id).count()
        })
    return board

# --- API ENDPOINTS ---

# 1. Authentication Router
@app.post("/api/auth/register")
def register_user(payload: UserRegister, db: Session = Depends(get_db)):
    config = get_current_phase_config(db)
    if config.current_phase != EventPhase.REGISTRATION:
        raise HTTPException(status_code=400, detail="Registration phase is closed.")
        
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered.")
        
    user = User(
        name=payload.name,
        email=payload.email,
        password_hash=get_password_hash(payload.password),
        role=UserRole.EMPLOYEE,
        skills=payload.skills,
        tier=payload.tier,
        hired=False
    )
    db.add(user)
    db.commit()
    log_audit(db, user.id, "USER_REGISTER", "User", user.id, {"email": user.email})
    return {"message": "Registration successful."}

@app.post("/api/auth/login")
def login_user(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=400, detail="Invalid email or password.")
        
    # Check if user is associated with any company
    company_id = None
    member = db.query(CompanyMember).filter(CompanyMember.user_id == user.id).first()
    if member:
        company_id = member.company_id
        
    token = create_access_token(data={
        "sub": user.email,
        "id": user.id,
        "role": user.role.value,
        "company_id": company_id
    })
    return {"access_token": token, "token_type": "bearer"}

@app.get("/api/auth/me")
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    member = db.query(CompanyMember).filter(CompanyMember.user_id == current_user.id).first()
    company = None
    if member:
        comp = db.query(Company).filter(Company.id == member.company_id).first()
        if comp:
            company = {
                "id": comp.id,
                "name": comp.name,
                "role": member.role,
                "coins": comp.coins,
                "valuation": comp.valuation
            }
    
    return {
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email,
        "role": current_user.role,
        "skills": current_user.skills,
        "tier": current_user.tier,
        "hired": current_user.hired,
        "company": company
    }

# 2. Quiz System (CEO Selection)
# Static questions for the quiz
QUIZ_QUESTIONS = [
    {"id": "q1", "question": "What is the primary formula for Burn Rate?", "options": ["(Starting Cash - Ending Cash) / Months", "Revenue - Operating Expenses", "Cost of Goods Sold / Revenue", "Valuation / Capital Raised"], "answer": "A"},
    {"id": "q2", "question": "Which of the following describes a product-market fit indicator?", "options": ["High Customer Acquisition Cost", "High Net Promoter Score & Organic Retention", "Raising a large Series A round", "Having a high initial valuation"], "answer": "B"},
    {"id": "q3", "question": "What does LTV:CAC ratio represent?", "options": ["Lifetime Value relative to Customer Acquisition Cost", "Lead Time Value relative to Capital Asset Cost", "Liquidity Total Value relative to Coin Asset Conversion", "Leverage Trading Valuation relative to Cash Account Credit"], "answer": "A"},
    {"id": "q4", "question": "Which document outlines the terms and conditions of a venture investment?", "options": ["Cap Table", "Term Sheet", "Pitch Deck", "Articles of Incorporation"], "answer": "B"},
    {"id": "q5", "question": "What is 'Runway' in startup context?", "options": ["The launch track of shipping drone products", "The time until a startup runs out of cash", "The marketing timeline before launch", "The layout of pitch presentations"], "answer": "B"},
]

@app.get("/api/quiz/questions")
def get_quiz_questions(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    config = get_current_phase_config(db)
    if config.current_phase != EventPhase.QUIZ:
        raise HTTPException(status_code=400, detail="Quiz phase is not active.")
    return QUIZ_QUESTIONS

@app.post("/api/quiz/submit")
def submit_quiz(payload: QuizSubmit, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    config = get_current_phase_config(db)
    if config.current_phase != EventPhase.QUIZ:
        raise HTTPException(status_code=400, detail="Quiz phase is not active.")
        
    score = 0
    for q in QUIZ_QUESTIONS:
        q_id = q["id"]
        correct_ans = q["answer"]
        submitted_ans = payload.answers.get(q_id)
        if submitted_ans == correct_ans:
            score += 10
            
    # Save score to User skills temporarily or log it
    current_user.skills = {**(current_user.skills or {}), "quiz_score": score, "quiz_submitted_at": datetime.utcnow().isoformat()}
    db.commit()
    log_audit(db, current_user.id, "QUIZ_SUBMIT", "User", current_user.id, {"score": score})
    return {"score": score, "message": "Quiz submitted successfully."}

@app.get("/api/quiz/leaderboard")
def get_quiz_leaderboard(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    users = db.query(User).filter(User.role == UserRole.EMPLOYEE).all()
    results = []
    for u in users:
        quiz_data = u.skills or {}
        score = quiz_data.get("quiz_score")
        if score is not None:
            results.append({
                "id": u.id,
                "name": u.name,
                "score": score,
                "submitted_at": quiz_data.get("quiz_submitted_at", "")
            })
    # Sort by score DESC, then by time ASC
    results.sort(key=lambda x: (-x["score"], x["submitted_at"]))
    return results[:10]

# 3. Company & Team Operations
@app.post("/api/company/create")
def create_company(payload: CompanyCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    config = get_current_phase_config(db)
    if current_user.role != UserRole.CEO:
        raise HTTPException(status_code=403, detail="Only selected CEOs can create a company.")
        
    # Check if CEO already has a company
    existing_member = db.query(CompanyMember).filter(CompanyMember.user_id == current_user.id).first()
    if existing_member:
        raise HTTPException(status_code=400, detail="You are already in a company.")
        
    company = Company(
        name=payload.name,
        tagline=payload.tagline,
        logo_id=payload.logo_id,
        coins=1000,  # Seed starting coins
        valuation=1000
    )
    db.add(company)
    db.flush() # Populate company.id
    
    member = CompanyMember(
        company_id=company.id,
        user_id=current_user.id,
        role="CEO"
    )
    db.add(member)
    db.commit()
    
    log_audit(db, current_user.id, "COMPANY_CREATE", "Company", company.id, {"name": company.name})
    return {"message": "Company created successfully.", "company_id": company.id}

@app.get("/api/company/my")
def get_my_company(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    member = db.query(CompanyMember).filter(CompanyMember.user_id == current_user.id).first()
    if not member:
        raise HTTPException(status_code=404, detail="You are not a member of any company.")
        
    company = db.query(Company).filter(Company.id == member.company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found.")
        
    # Get team members
    team = []
    members = db.query(CompanyMember).filter(CompanyMember.company_id == company.id).all()
    for m in members:
        team.append({
            "id": m.user.id,
            "name": m.user.name,
            "email": m.user.email,
            "role": m.role,
            "tier": m.user.tier,
            "skills": m.user.skills
        })
        
    # Get resources
    resources = db.query(Resource).filter(Resource.owner_company_id == company.id).all()
    res_list = [{
        "id": r.id,
        "name": r.name,
        "category": r.category,
        "value": r.value,
        "effect_type": r.effect_type,
        "effect_amount": r.effect_amount
    } for r in resources]
    
    return {
        "id": company.id,
        "name": company.name,
        "tagline": company.tagline,
        "logo_id": company.logo_id,
        "coins": company.coins,
        "valuation": company.valuation,
        "innovation_score": company.innovation_score,
        "market_score": company.market_score,
        "technical_score": company.technical_score,
        "pitch_score": company.pitch_score,
        "team": team,
        "resources": res_list
    }

# 4. Hiring Marketplace Router
@app.get("/api/marketplace/employees")
def list_available_employees(db: Session = Depends(get_db)):
    # Fetch all employees who are not hired
    employees = db.query(User).filter(User.role == UserRole.EMPLOYEE, User.hired == False).all()
    return [{
        "id": e.id,
        "name": e.name,
        "skills": e.skills,
        "tier": e.tier,
        "salary": 100 if e.tier == EmployeeTier.JUNIOR else (150 if e.tier == EmployeeTier.SENIOR else 200)
    } for e in employees]

@app.post("/api/marketplace/hire/{employee_id}")
async def hire_employee(employee_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    config = get_current_phase_config(db)
    if config.current_phase != EventPhase.HIRING:
        raise HTTPException(status_code=400, detail="Hiring market is closed.")
    if config.is_frozen:
        raise HTTPException(status_code=400, detail="System actions are currently frozen.")
        
    if current_user.role != UserRole.CEO:
        raise HTTPException(status_code=403, detail="Only CEOs can hire employees.")
        
    ceo_member = db.query(CompanyMember).filter(CompanyMember.user_id == current_user.id).first()
    company = db.query(Company).filter(Company.id == ceo_member.company_id).first()
    
    employee = db.query(User).filter(User.id == employee_id, User.role == UserRole.EMPLOYEE).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found.")
    if employee.hired:
        raise HTTPException(status_code=400, detail="Employee is already hired.")
        
    salary = 100 if employee.tier == EmployeeTier.JUNIOR else (150 if employee.tier == EmployeeTier.SENIOR else 200)
    
    if company.coins < salary:
        raise HTTPException(status_code=400, detail="Insufficient Venture Coins.")
        
    # Execute hire
    company.coins -= salary
    employee.hired = True
    
    member = CompanyMember(
        company_id=company.id,
        user_id=employee.id,
        role="EMPLOYEE"
    )
    db.add(member)
    db.commit()
    
    # Recalculate dynamic scores & broadcast
    update_company_scores_and_valuation(db, company.id)
    await send_hiring_update(employee.id, employee.name, company.id, company.name, employee.tier.value, salary)
    
    # Global leaderboard broadcast
    await broadcast_leaderboard_update(get_leaderboard_data(db))
    
    log_audit(db, current_user.id, "HIRE_EMPLOYEE", "User", employee.id, {"company_id": company.id, "salary": salary})
    return {"message": f"Successfully hired {employee.name}."}

# 5. Live Auction Router
@app.get("/api/auction/active")
def get_active_auction(db: Session = Depends(get_db)):
    active_item = db.query(AuctionItem).filter(AuctionItem.is_active == True).first()
    if not active_item:
        return {"active": False}
        
    bidder_name = "None"
    if active_item.highest_bidder_id:
        bidder = db.query(Company).filter(Company.id == active_item.highest_bidder_id).first()
        bidder_name = bidder.name if bidder else "None"
        
    return {
        "active": True,
        "id": active_item.id,
        "name": active_item.name,
        "category": active_item.category,
        "base_price": active_item.base_price,
        "current_bid": active_item.current_bid,
        "highest_bidder_id": active_item.highest_bidder_id,
        "highest_bidder_name": bidder_name,
        "end_time": active_item.end_time.isoformat() if active_item.end_time else None
    }

@app.post("/api/auction/bid")
async def place_bid(payload: BidSubmit, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    config = get_current_phase_config(db)
    if config.current_phase not in [EventPhase.IDEA_AUCTION, EventPhase.RESOURCE_AUCTION]:
        raise HTTPException(status_code=400, detail="Auctions are not open.")
    if config.is_frozen:
        raise HTTPException(status_code=400, detail="System actions are currently frozen.")
        
    if current_user.role != UserRole.CEO:
        raise HTTPException(status_code=403, detail="Only CEOs can bid in auctions.")
        
    ceo_member = db.query(CompanyMember).filter(CompanyMember.user_id == current_user.id).first()
    company = db.query(Company).filter(Company.id == ceo_member.company_id).first()
    
    active_item = db.query(AuctionItem).filter(AuctionItem.is_active == True).first()
    if not active_item:
        raise HTTPException(status_code=404, detail="No active auction item.")
        
    # Check expiry
    if active_item.end_time and datetime.utcnow() > active_item.end_time:
        raise HTTPException(status_code=400, detail="Auction has expired.")
        
    # Validate bid amount
    min_required_bid = active_item.current_bid + 20 if active_item.current_bid > 0 else active_item.base_price
    if payload.bid_amount < min_required_bid:
        raise HTTPException(status_code=400, detail=f"Bid must be at least {min_required_bid} VC.")
        
    if company.coins < payload.bid_amount:
        raise HTTPException(status_code=400, detail="Insufficient Venture Coins.")
        
    # Place Bid
    active_item.current_bid = payload.bid_amount
    active_item.highest_bidder_id = company.id
    
    # Extend timer on bid close to tension effects (e.g. +10 seconds if bid is placed in last 10s)
    if active_item.end_time:
        remaining = (active_item.end_time - datetime.utcnow()).total_seconds()
        if remaining < 15:
            active_item.end_time = datetime.utcnow() + timedelta(seconds=15)
            
    db.commit()
    
    await broadcast_auction_bid(
        active_item.id,
        active_item.current_bid,
        company.id,
        company.name,
        active_item.end_time.isoformat() if active_item.end_time else ""
    )
    
    log_audit(db, current_user.id, "PLACE_BID", "AuctionItem", active_item.id, {"bid": payload.bid_amount})
    return {"message": "Bid placed successfully."}

# 6. Negotiation/Trading Center Router
@app.post("/api/trade/offer")
async def create_trade_offer(payload: TradeRequestCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    config = get_current_phase_config(db)
    if config.current_phase != EventPhase.NEGOTIATION:
        raise HTTPException(status_code=400, detail="Negotiation phase is closed.")
    if config.is_frozen:
        raise HTTPException(status_code=400, detail="System actions are currently frozen.")
        
    if current_user.role != UserRole.CEO:
        raise HTTPException(status_code=403, detail="Only CEOs can propose trades.")
        
    sender_ceo = db.query(CompanyMember).filter(CompanyMember.user_id == current_user.id).first()
    sender_company_id = sender_ceo.company_id
    
    if sender_company_id == payload.receiver_company_id:
        raise HTTPException(status_code=400, detail="Cannot trade with yourself.")
        
    # Check sender balance
    sender_company = db.query(Company).filter(Company.id == sender_company_id).first()
    if sender_company.coins < payload.coins_offer:
        raise HTTPException(status_code=400, detail="Insufficient Venture Coins to offer.")
        
    # Validate items ownership
    for r_id in payload.give_resource_ids:
        res = db.query(Resource).filter(Resource.id == r_id, Resource.owner_company_id == sender_company_id).first()
        if not res:
            raise HTTPException(status_code=400, detail=f"You do not own resource {r_id}.")
            
    for r_id in payload.take_resource_ids:
        res = db.query(Resource).filter(Resource.id == r_id, Resource.owner_company_id == payload.receiver_company_id).first()
        if not res:
            raise HTTPException(status_code=400, detail=f"Receiver does not own resource {r_id}.")
            
    # Create trade offer
    trade = TradeOffer(
        sender_company_id=sender_company_id,
        receiver_company_id=payload.receiver_company_id,
        coins_offer=payload.coins_offer,
        coins_request=payload.coins_request,
        status="PENDING"
    )
    db.add(trade)
    db.flush()
    
    # Add items
    for r_id in payload.give_resource_ids:
        item = TradeOfferItem(trade_id=trade.id, resource_id=r_id, direction="GIVE")
        db.add(item)
    for r_id in payload.take_resource_ids:
        item = TradeOfferItem(trade_id=trade.id, resource_id=r_id, direction="TAKE")
        db.add(item)
        
    db.commit()
    
    # Emit alert to receiver
    await send_trade_offer_received(payload.receiver_company_id, {
        "id": trade.id,
        "sender_company_name": sender_company.name,
        "coins_offer": payload.coins_offer,
        "coins_request": payload.coins_request,
        "give_resources": [db.query(Resource).filter(Resource.id == rid).first().name for rid in payload.give_resource_ids],
        "take_resources": [db.query(Resource).filter(Resource.id == rid).first().name for rid in payload.take_resource_ids]
    })
    
    log_audit(db, current_user.id, "CREATE_TRADE", "TradeOffer", trade.id, {})
    return {"message": "Trade offer submitted.", "trade_id": trade.id}

@app.get("/api/trade/pending")
def view_pending_trades(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    member = db.query(CompanyMember).filter(CompanyMember.user_id == current_user.id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Not in a company.")
        
    trades = db.query(TradeOffer).filter(
        (TradeOffer.sender_company_id == member.company_id) | (TradeOffer.receiver_company_id == member.company_id),
        TradeOffer.status == "PENDING"
    ).all()
    
    results = []
    for t in trades:
        sender_name = db.query(Company).filter(Company.id == t.sender_company_id).first().name
        receiver_name = db.query(Company).filter(Company.id == t.receiver_company_id).first().name
        
        give_items = [item.resource.name for item in t.items if item.direction == "GIVE"]
        take_items = [item.resource.name for item in t.items if item.direction == "TAKE"]
        
        results.append({
            "id": t.id,
            "sender_company_id": t.sender_company_id,
            "sender_company_name": sender_name,
            "receiver_company_id": t.receiver_company_id,
            "receiver_company_name": receiver_name,
            "coins_offer": t.coins_offer,
            "coins_request": t.coins_request,
            "give_resources": give_items,
            "take_resources": take_items,
            "role": "SENDER" if t.sender_company_id == member.company_id else "RECEIVER"
        })
    return results

@app.post("/api/trade/accept/{trade_id}")
async def accept_trade(trade_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    config = get_current_phase_config(db)
    if config.current_phase != EventPhase.NEGOTIATION:
        raise HTTPException(status_code=400, detail="Negotiation phase is closed.")
    if config.is_frozen:
        raise HTTPException(status_code=400, detail="System actions are currently frozen.")
        
    if current_user.role != UserRole.CEO:
        raise HTTPException(status_code=403, detail="Only CEOs can accept trades.")
        
    receiver_ceo = db.query(CompanyMember).filter(CompanyMember.user_id == current_user.id).first()
    trade = db.query(TradeOffer).filter(TradeOffer.id == trade_id, TradeOffer.status == "PENDING").first()
    if not trade:
        raise HTTPException(status_code=404, detail="Pending trade not found.")
        
    if trade.receiver_company_id != receiver_ceo.company_id:
        raise HTTPException(status_code=403, detail="You are not authorized to accept this trade.")
        
    sender_company = db.query(Company).filter(Company.id == trade.sender_company_id).first()
    receiver_company = db.query(Company).filter(Company.id == trade.receiver_company_id).first()
    
    # Double check balances
    if sender_company.coins < trade.coins_offer:
        raise HTTPException(status_code=400, detail=f"Sender company has insufficient coins.")
    if receiver_company.coins < trade.coins_request:
        raise HTTPException(status_code=400, detail=f"Receiver company has insufficient coins.")
        
    # Double check items ownership
    give_items = [item.resource for item in trade.items if item.direction == "GIVE"]
    take_items = [item.resource for item in trade.items if item.direction == "TAKE"]
    
    for res in give_items:
        if res.owner_company_id != trade.sender_company_id:
            raise HTTPException(status_code=400, detail=f"Sender no longer owns resource {res.name}.")
            
    for res in take_items:
        if res.owner_company_id != trade.receiver_company_id:
            raise HTTPException(status_code=400, detail=f"Receiver no longer owns resource {res.name}.")
            
    # Execute Coin transfer
    sender_company.coins -= trade.coins_offer
    sender_company.coins += trade.coins_request
    
    receiver_company.coins += trade.coins_offer
    receiver_company.coins -= trade.coins_request
    
    # Execute Resource Transfer
    for res in give_items:
        res.owner_company_id = trade.receiver_company_id
    for res in take_items:
        res.owner_company_id = trade.sender_company_id
        
    trade.status = "ACCEPTED"
    db.commit()
    
    # Recalculate valuations for both
    update_company_scores_and_valuation(db, sender_company.id)
    update_company_scores_and_valuation(db, receiver_company.id)
    
    # Broadcast status
    await send_trade_offer_status(trade.sender_company_id, trade.id, "ACCEPTED")
    
    # Broadcast dynamic valuations & live dashboard details
    await broadcast_leaderboard_update(get_leaderboard_data(db))
    
    # Send custom updates to individual company rooms
    await send_company_update(sender_company.id, sender_company.coins, sender_company.valuation, {"tech": sender_company.technical_score, "market": sender_company.market_score, "innov": sender_company.innovation_score})
    await send_company_update(receiver_company.id, receiver_company.coins, receiver_company.valuation, {"tech": receiver_company.technical_score, "market": receiver_company.market_score, "innov": receiver_company.innovation_score})
    
    log_audit(db, current_user.id, "ACCEPT_TRADE", "TradeOffer", trade.id, {})
    return {"message": "Trade accepted successfully."}

@app.post("/api/trade/reject/{trade_id}")
async def reject_trade(trade_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != UserRole.CEO:
        raise HTTPException(status_code=403, detail="Only CEOs can reject trades.")
        
    ceo = db.query(CompanyMember).filter(CompanyMember.user_id == current_user.id).first()
    trade = db.query(TradeOffer).filter(TradeOffer.id == trade_id, TradeOffer.status == "PENDING").first()
    if not trade:
        raise HTTPException(status_code=404, detail="Trade not found.")
        
    if trade.receiver_company_id != ceo.company_id and trade.sender_company_id != ceo.company_id:
        raise HTTPException(status_code=403, detail="Unauthorized.")
        
    trade.status = "REJECTED"
    db.commit()
    
    if trade.sender_company_id != ceo.company_id:
        await send_trade_offer_status(trade.sender_company_id, trade.id, "REJECTED")
        
    log_audit(db, current_user.id, "REJECT_TRADE", "TradeOffer", trade.id, {})
    return {"message": "Trade rejected."}

# 7. Judge Scoring Router
@app.post("/api/judge/score")
async def submit_pitch_score(payload: ScoreSubmit, current_user: User = Depends(require_admin_or_judge), db: Session = Depends(get_db)):
    config = get_current_phase_config(db)
    if config.current_phase != EventPhase.PITCHING:
        raise HTTPException(status_code=400, detail="Pitching scoring is only open in PITCHING phase.")
        
    existing_score = db.query(PitchScore).filter(
        PitchScore.company_id == payload.company_id,
        PitchScore.judge_id == current_user.id
    ).first()
    
    if existing_score:
        # Update existing
        existing_score.innovation = payload.innovation
        existing_score.feasibility = payload.feasibility
        existing_score.scalability = payload.scalability
        existing_score.presentation = payload.presentation
        existing_score.strategy = payload.strategy
    else:
        # Create new
        score = PitchScore(
            company_id=payload.company_id,
            judge_id=current_user.id,
            innovation=payload.innovation,
            feasibility=payload.feasibility,
            scalability=payload.scalability,
            presentation=payload.presentation,
            strategy=payload.strategy
        )
        db.add(score)
        
    db.commit()
    
    # Recalculate dynamic company statistics
    update_company_scores_and_valuation(db, payload.company_id)
    await broadcast_leaderboard_update(get_leaderboard_data(db))
    
    log_audit(db, current_user.id, "JUDGE_SCORE", "Company", payload.company_id, {"score": payload.model_dump()})
    return {"message": "Score submitted successfully."}

@app.get("/api/judge/scores")
def get_scores_summary(db: Session = Depends(get_db)):
    companies = db.query(Company).all()
    results = []
    for c in companies:
        scores = db.query(PitchScore).filter(PitchScore.company_id == c.id).all()
        results.append({
            "company_id": c.id,
            "company_name": c.name,
            "total_scores_submitted": len(scores),
            "pitch_score_value": c.pitch_score
        })
    return results

# 8. Admin Control Center & Emergency Override Router
@app.post("/api/admin/phase")
async def update_event_phase(phase: EventPhase, duration_minutes: int = 15, current_user: User = Depends(require_admin), db: Session = Depends(get_db)):
    config = get_current_phase_config(db)
    
    # Take database snapshots before phase transition for safety rollback
    companies = db.query(Company).all()
    for c in companies:
        snapshot = CompanySnapshot(
            company_id=c.id,
            phase=config.current_phase,
            coins=c.coins,
            valuation=c.valuation,
            innovation_score=c.innovation_score,
            market_score=c.market_score,
            technical_score=c.technical_score,
            pitch_score=c.pitch_score,
            timestamp=datetime.utcnow()
        )
        db.add(snapshot)
        
    config.current_phase = phase
    config.phase_start_time = datetime.utcnow()
    config.phase_end_time = datetime.utcnow() + timedelta(minutes=duration_minutes)
    config.is_paused = False
    
    db.commit()
    
    # Emit phase change to all WebSockets
    await broadcast_phase_change(
        phase.value,
        config.phase_start_time.isoformat(),
        config.phase_end_time.isoformat(),
        config.is_paused,
        config.is_frozen
    )
    
    log_audit(db, current_user.id, "CHANGE_PHASE", "GameConfig", 1, {"phase": phase.value, "duration": duration_minutes})
    return {"message": f"Phase updated to {phase.value}."}

@app.post("/api/admin/override/{action}")
async def admin_override_action(action: str, current_user: User = Depends(require_admin), db: Session = Depends(get_db)):
    config = get_current_phase_config(db)
    
    if action == "pause":
        config.is_paused = True
    elif action == "resume":
        config.is_paused = False
    elif action == "extend":
        if config.phase_end_time:
            config.phase_end_time += timedelta(minutes=5)
    elif action == "freeze":
        config.is_frozen = True
    elif action == "unfreeze":
        config.is_frozen = False
    elif action == "rollback":
        # Rollback company coins and scores to the previous phase using snapshot
        # Find latest phase snapshot
        latest_snapshot_phase = db.query(CompanySnapshot.phase).order_by(CompanySnapshot.timestamp.desc()).first()
        if latest_snapshot_phase:
            target_phase = latest_snapshot_phase[0]
            snapshots = db.query(CompanySnapshot).filter(CompanySnapshot.phase == target_phase).all()
            for snap in snapshots:
                company = db.query(Company).filter(Company.id == snap.company_id).first()
                if company:
                    company.coins = snap.coins
                    company.valuation = snap.valuation
                    company.innovation_score = snap.innovation_score
                    company.market_score = snap.market_score
                    company.technical_score = snap.technical_score
                    company.pitch_score = snap.pitch_score
            config.current_phase = target_phase
            db.commit()
            print(f"Rollback completed to phase: {target_phase}")
    else:
        raise HTTPException(status_code=400, detail="Invalid override action.")
        
    db.commit()
    
    # Notify clients
    await broadcast_phase_change(
        config.current_phase.value,
        config.phase_start_time.isoformat(),
        config.phase_end_time.isoformat() if config.phase_end_time else "",
        config.is_paused,
        config.is_frozen
    )
    
    log_audit(db, current_user.id, f"OVERRIDE_{action.upper()}", "GameConfig", 1, {})
    return {"message": f"Action {action} executed successfully."}

@app.post("/api/admin/breaking-news")
async def broadcast_news(title: str = Body(...), message: str = Body(...), priority: str = Body("HIGH"), current_user: User = Depends(require_admin), db: Session = Depends(get_db)):
    # Save announcement to DB
    ann = Announcement(
        title=title,
        message=message,
        priority=priority,
        created_at=datetime.utcnow(),
        expires_at=datetime.utcnow() + timedelta(minutes=10)
    )
    db.add(ann)
    db.commit()
    
    # Broadcast to all clients
    await broadcast_breaking_news(title, message, priority)
    
    log_audit(db, current_user.id, "BROADCAST_NEWS", "Announcement", ann.id, {"title": title})
    return {"message": "Breaking news broadcasted."}

# Admin Quiz Completion (Selection of top 6 CEOs)
@app.post("/api/admin/quiz/conclude")
async def conclude_quiz(current_user: User = Depends(require_admin), db: Session = Depends(get_db)):
    config = get_current_phase_config(db)
    if config.current_phase != EventPhase.QUIZ:
        raise HTTPException(status_code=400, detail="Quiz phase is not currently active.")
        
    # Fetch quiz submissions sorted by score and submission time
    users = db.query(User).filter(User.role == UserRole.EMPLOYEE).all()
    submissions = []
    for u in users:
        quiz_data = u.skills or {}
        score = quiz_data.get("quiz_score")
        if score is not None:
            submissions.append((u, score, quiz_data.get("quiz_submitted_at", "")))
            
    # Sort: High score first, then earliest timestamp
    submissions.sort(key=lambda x: (-x[1], x[2]))
    
    # Promote top 6
    promoted = []
    for idx, (user, score, _) in enumerate(submissions[:6]):
        user.role = UserRole.CEO
        promoted.append({"id": user.id, "name": user.name, "score": score})
        
    db.commit()
    
    # Broadcast new CEOs list
    await broadcast_breaking_news(
        "CEOs DESIGNATED",
        f"Quiz Concluded. Top 6 founders promoted to CEO: {', '.join([p['name'] for p in promoted])}"
    )
    
    log_audit(db, current_user.id, "CONCLUDE_QUIZ", "User", None, {"promoted": promoted})
    return {"promoted_ceos": promoted}

# Admin Auction Control
@app.post("/api/admin/auction/list")
async def list_auction_item(name: str = Body(...), category: str = Body(...), base_price: int = Body(...), duration_seconds: int = Body(60), current_user: User = Depends(require_admin), db: Session = Depends(get_db)):
    # Deactivate any currently active auction items
    db.query(AuctionItem).filter(AuctionItem.is_active == True).update({"is_active": False})
    
    item = AuctionItem(
        name=name,
        category=category,
        base_price=base_price,
        current_bid=0,
        highest_bidder_id=None,
        is_active=True,
        end_time=datetime.utcnow() + timedelta(seconds=duration_seconds)
    )
    db.add(item)
    db.commit()
    
    # Broadcast to all clients
    await broadcast_auction_bid(item.id, 0, 0, "None", item.end_time.isoformat())
    
    log_audit(db, current_user.id, "LIST_AUCTION_ITEM", "AuctionItem", item.id, {"name": name, "price": base_price})
    return {"message": f"Listed {name} for auction.", "id": item.id}

@app.post("/api/admin/auction/close")
async def close_auction(current_user: User = Depends(require_admin), db: Session = Depends(get_db)):
    active_item = db.query(AuctionItem).filter(AuctionItem.is_active == True).first()
    if not active_item:
        raise HTTPException(status_code=404, detail="No active auction to close.")
        
    active_item.is_active = False
    
    winner_name = "None"
    if active_item.highest_bidder_id:
        winner = db.query(Company).filter(Company.id == active_item.highest_bidder_id).first()
        winner_name = winner.name if winner else "None"
        
        # Deduct coins from company
        winner.coins -= active_item.current_bid
        
        # Check effect mapping of resource
        effect_map = {
            "AI Tutor Idea": ("INNOVATION", 5, "IDEA"),
            "Smart Traffic Idea": ("INNOVATION", 8, "IDEA"),
            "AgriTech AI Idea": ("INNOVATION", 10, "IDEA"),
            "Health AI Idea": ("INNOVATION", 12, "IDEA"),
            "Drone Logistics Idea": ("INNOVATION", 15, "IDEA"),
            "Campus Assistant Idea": ("INNOVATION", 8, "IDEA"),
            "GPU Cluster": ("TECHNICAL", 10, "INFRASTRUCTURE"),
            "Cloud Credits": ("TECHNICAL", 5, "INFRASTRUCTURE"),
            "Marketing Agency": ("MARKET", 10, "MARKETING"),
            "Patent Lawyer": ("INNOVATION", 5, "LEGAL"),
            "Investor Mentor": ("PITCH", 10, "MENTORSHIP"),
        }
        
        # Create resource ownership
        effect_info = effect_map.get(active_item.name, ("INNOVATION", 5, active_item.category))
        
        res = Resource(
            name=active_item.name,
            category=effect_info[2],
            value=active_item.current_bid,
            effect_type=effect_info[0],
            effect_amount=effect_info[1],
            owner_company_id=winner.id
        )
        db.add(res)
        db.flush()
        
        # Recalculate dynamic valuation
        update_company_scores_and_valuation(db, winner.id)
        
        await broadcast_auction_ended(active_item.id, winner.id, winner.name, active_item.current_bid)
        await send_company_update(winner.id, winner.coins, winner.valuation, {"tech": winner.technical_score, "market": winner.market_score, "innov": winner.innovation_score})
        
    db.commit()
    
    # Broadcast updated leaderboard
    await broadcast_leaderboard_update(get_leaderboard_data(db))
    
    log_audit(db, current_user.id, "CLOSE_AUCTION", "AuctionItem", active_item.id, {"winner": winner_name, "price": active_item.current_bid})
    return {"message": "Auction closed.", "winner": winner_name}

# View leaderboard and live events list
@app.get("/api/admin/logs")
def get_admin_audit_logs(current_user: User = Depends(require_admin), db: Session = Depends(get_db)):
    logs = db.query(AuditLog).order_by(AuditLog.timestamp.desc()).limit(30).all()
    return [{
        "id": l.id,
        "timestamp": l.timestamp.isoformat(),
        "action_type": l.action_type,
        "actor_id": l.actor_user_id,
        "target_type": l.target_type,
        "target_id": l.target_id,
        "payload": json.loads(l.payload_json) if l.payload_json else {}
    } for l in logs]

@app.get("/api/live/leaderboard")
def live_leaderboard(db: Session = Depends(get_db)):
    return get_leaderboard_data(db)

@app.get("/api/live/events")
def get_live_events(db: Session = Depends(get_db)):
    # Get recent announcements/market events
    events = db.query(Announcement).order_by(Announcement.created_at.desc()).limit(10).all()
    return [{
        "id": e.id,
        "title": e.title,
        "message": e.message,
        "priority": e.priority,
        "timestamp": e.created_at.isoformat()
    } for e in events]

@app.get("/api/live/phase")
def get_live_phase(db: Session = Depends(get_db)):
    config = get_current_phase_config(db)
    return {
        "phase": config.current_phase.value,
        "phase_start_time": config.phase_start_time.isoformat(),
        "phase_end_time": config.phase_end_time.isoformat() if config.phase_end_time else "",
        "is_paused": config.is_paused,
        "is_frozen": config.is_frozen
    }

# --- MANUAL RECOVERY APIS FOR RUNTIME CORRECTIONS ---
@app.post("/api/admin/manual/coins")
def manual_adjust_coins(company_id: int = Body(...), amount: int = Body(...), current_user: User = Depends(require_admin), db: Session = Depends(get_db)):
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found.")
    company.coins = amount
    db.commit()
    update_company_scores_and_valuation(db, company.id)
    log_audit(db, current_user.id, "MANUAL_ADJUST_COINS", "Company", company.id, {"coins": amount})
    return {"message": f"Company coins manual overwrite set to {amount}."}

@app.post("/api/admin/manual/resource")
def manual_adjust_resource(resource_id: int = Body(...), owner_company_id: Optional[int] = Body(...), current_user: User = Depends(require_admin), db: Session = Depends(get_db)):
    res = db.query(Resource).filter(Resource.id == resource_id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Resource not found.")
    old_owner = res.owner_company_id
    res.owner_company_id = owner_company_id
    db.commit()
    if old_owner:
        update_company_scores_and_valuation(db, old_owner)
    if owner_company_id:
        update_company_scores_and_valuation(db, owner_company_id)
    log_audit(db, current_user.id, "MANUAL_ADJUST_RESOURCE", "Resource", res.id, {"owner": owner_company_id})
    return {"message": f"Resource owner adjusted successfully."}

@app.post("/api/admin/manual/membership")
def manual_adjust_membership(user_id: int = Body(...), company_id: Optional[int] = Body(...), role: str = Body(...), current_user: User = Depends(require_admin), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    
    # Remove existing company membership
    db.query(CompanyMember).filter(CompanyMember.user_id == user_id).delete()
    
    if company_id:
        member = CompanyMember(company_id=company_id, user_id=user_id, role=role)
        db.add(member)
        user.hired = True
        if role == "CEO":
            user.role = UserRole.CEO
        else:
            user.role = UserRole.EMPLOYEE
    else:
        user.hired = False
        user.role = UserRole.EMPLOYEE
        
    db.commit()
    if company_id:
        update_company_scores_and_valuation(db, company_id)
    log_audit(db, current_user.id, "MANUAL_ADJUST_MEMBERSHIP", "User", user.id, {"company_id": company_id, "role": role})
    return {"message": "Membership corrected successfully."}

# Mount Socket.IO application
asgi_app = socketio.ASGIApp(sio, other_asgi_app=app, socketio_path="/socket.io")
