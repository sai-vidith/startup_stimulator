import socketio
from jose import jwt
from .auth import SECRET_KEY, ALGORITHM

sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins='*')

# Map of active sessions: sid -> user_id
session_users = {}

@sio.event
async def connect(sid, environ, auth=None):
    print(f"Socket connecting: {sid}")
    token = None
    if auth and isinstance(auth, dict):
        token = auth.get("token")
    
    # Fallback to query params if not in auth payload
    if not token and 'QUERY_STRING' in environ:
        from urllib.parse import parse_qs
        params = parse_qs(environ['QUERY_STRING'])
        if 'token' in params:
            token = params['token'][0]

    # Always join global broadcast room
    await sio.enter_room(sid, "global")
    
    if token:
        try:
            payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
            user_id = payload.get("id")
            email = payload.get("sub")
            role = payload.get("role")
            company_id = payload.get("company_id")
            
            session_users[sid] = {
                "user_id": user_id,
                "email": email,
                "role": role,
                "company_id": company_id
            }
            
            # Join role specific room
            if role:
                await sio.enter_room(sid, f"role_{role}")
                print(f"User {email} (role: {role}) joined room: role_{role}")
            
            # Join company specific room
            if company_id:
                await sio.enter_room(sid, f"company_{company_id}")
                print(f"User {email} joined room: company_{company_id}")
                
        except Exception as e:
            print(f"Socket connection JWT decode failure: {e}")
            # Still allow connection as anonymous/global listener
            pass
    else:
        print("Socket connected anonymously.")

@sio.event
async def disconnect(sid):
    print(f"Socket disconnected: {sid}")
    if sid in session_users:
        del session_users[sid]

# Realtime Broadcasters
async def broadcast_phase_change(phase: str, start_time: str, end_time: str, is_paused: bool, is_frozen: bool):
    await sio.emit("phase_change", {
        "phase": phase,
        "phase_start_time": start_time,
        "phase_end_time": end_time,
        "is_paused": is_paused,
        "is_frozen": is_frozen
    }, room="global")

async def broadcast_breaking_news(title: str, message: str, priority: str = "HIGH"):
    await sio.emit("breaking_news", {
        "title": title,
        "message": message,
        "priority": priority
    }, room="global")

async def broadcast_leaderboard_update(leaderboard_data: list):
    await sio.emit("leaderboard_update", {
        "leaderboard": leaderboard_data
    }, room="global")

async def broadcast_auction_bid(item_id: int, current_bid: int, highest_bidder_id: int, highest_bidder_name: str, end_time: str):
    await sio.emit("auction_bid", {
        "item_id": item_id,
        "current_bid": current_bid,
        "highest_bidder_id": highest_bidder_id,
        "highest_bidder_name": highest_bidder_name,
        "end_time": end_time
    }, room="global")

async def broadcast_auction_ended(item_id: int, winner_company_id: int, winner_name: str, winning_bid: int):
    await sio.emit("auction_ended", {
        "item_id": item_id,
        "winner_company_id": winner_company_id,
        "winner_name": winner_name,
        "winning_bid": winning_bid
    }, room="global")

async def send_company_update(company_id: int, coins: int, valuation: int, scores: dict):
    await sio.emit("company_update", {
        "company_id": company_id,
        "coins": coins,
        "valuation": valuation,
        "scores": scores
    }, room=f"company_{company_id}")

async def send_hiring_update(user_id: int, name: str, company_id: int, company_name: str, tier: str, salary: int):
    # Notify CEO
    await sio.emit("hiring_update", {
        "user_id": user_id,
        "name": name,
        "company_id": company_id,
        "company_name": company_name,
        "tier": tier,
        "salary": salary,
        "status": "HIRED"
    }, room=f"company_{company_id}")
    # Broadcast globally for marketplace card grey-out
    await sio.emit("marketplace_hired", {
        "user_id": user_id,
        "company_id": company_id,
        "company_name": company_name
    }, room="global")

async def send_trade_offer_received(receiver_company_id: int, offer_data: dict):
    await sio.emit("trade_offer_received", offer_data, room=f"company_{receiver_company_id}")

async def send_trade_offer_status(sender_company_id: int, trade_id: int, status: str):
    await sio.emit("trade_offer_status", {
        "trade_id": trade_id,
        "status": status
    }, room=f"company_{sender_company_id}")
