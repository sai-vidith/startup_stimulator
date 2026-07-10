import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Enum as SqlEnum, JSON
from sqlalchemy.orm import relationship
from .database import Base

class EventPhase(str, enum.Enum):
    REGISTRATION = "REGISTRATION"
    QUIZ = "QUIZ"
    HIRING = "HIRING"
    IDEA_AUCTION = "IDEA_AUCTION"
    RESOURCE_AUCTION = "RESOURCE_AUCTION"
    STRATEGY = "STRATEGY"
    NEGOTIATION = "NEGOTIATION"
    PITCH_PREP = "PITCH_PREP"
    PITCHING = "PITCHING"
    COMPLETED = "COMPLETED"

class UserRole(str, enum.Enum):
    ADMIN = "ADMIN"
    CEO = "CEO"
    EMPLOYEE = "EMPLOYEE"
    JUDGE = "JUDGE"

class EmployeeTier(str, enum.Enum):
    JUNIOR = "JUNIOR"
    SENIOR = "SENIOR"
    EXPERT = "EXPERT"

class GameConfig(Base):
    __tablename__ = "game_configs"

    id = Column(Integer, primary_key=True, index=True)
    current_phase = Column(SqlEnum(EventPhase), default=EventPhase.REGISTRATION, nullable=False)
    phase_start_time = Column(DateTime, default=datetime.utcnow)
    phase_end_time = Column(DateTime, nullable=True)
    is_paused = Column(Boolean, default=False)
    is_frozen = Column(Boolean, default=False)

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(SqlEnum(UserRole), default=UserRole.EMPLOYEE, nullable=False)
    skills = Column(JSON, nullable=True)  # JSON representation of skill ratings
    tier = Column(SqlEnum(EmployeeTier), default=EmployeeTier.JUNIOR, nullable=False)
    hired = Column(Boolean, default=False)

    member_association = relationship("CompanyMember", back_populates="user", uselist=False)

class Company(Base):
    __tablename__ = "companies"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    tagline = Column(String, nullable=True)
    logo_id = Column(String, nullable=True)
    coins = Column(Integer, default=1000)
    innovation_score = Column(Integer, default=0)
    market_score = Column(Integer, default=0)
    technical_score = Column(Integer, default=0)
    pitch_score = Column(Integer, default=0)
    valuation = Column(Integer, default=1000)

    members = relationship("CompanyMember", back_populates="company", cascade="all, delete-orphan")
    resources = relationship("Resource", back_populates="owner_company")

class CompanyMember(Base):
    __tablename__ = "company_members"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    role = Column(String, nullable=False)  # "FOUNDER", "DEVELOPER", "MARKETER"
    joined_at = Column(DateTime, default=datetime.utcnow)

    company = relationship("Company", back_populates="members")
    user = relationship("User", back_populates="member_association")

class Resource(Base):
    __tablename__ = "resources"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    category = Column(String, nullable=False)  # "IDEA", "INFRASTRUCTURE", "MARKETING"
    value = Column(Integer, default=0)         # Base value/cost
    effect_type = Column(String, nullable=False) # "TECHNICAL", "MARKET", "INNOVATION", "PITCH"
    effect_amount = Column(Integer, default=0)
    owner_company_id = Column(Integer, ForeignKey("companies.id", ondelete="SET NULL"), nullable=True)

    owner_company = relationship("Company", back_populates="resources")

class TradeOffer(Base):
    __tablename__ = "trade_offers"

    id = Column(Integer, primary_key=True, index=True)
    sender_company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    receiver_company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    coins_offer = Column(Integer, default=0)
    coins_request = Column(Integer, default=0)
    status = Column(String, default="PENDING")  # PENDING, ACCEPTED, REJECTED

    items = relationship("TradeOfferItem", back_populates="trade_offer", cascade="all, delete-orphan")

class TradeOfferItem(Base):
    __tablename__ = "trade_offer_items"

    id = Column(Integer, primary_key=True, index=True)
    trade_id = Column(Integer, ForeignKey("trade_offers.id", ondelete="CASCADE"), nullable=False)
    resource_id = Column(Integer, ForeignKey("resources.id", ondelete="CASCADE"), nullable=False)
    direction = Column(String, nullable=False)  # "GIVE" / "TAKE"

    trade_offer = relationship("TradeOffer", back_populates="items")
    resource = relationship("Resource")

class AuctionItem(Base):
    __tablename__ = "auction_items"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    category = Column(String, nullable=False)  # "IDEA" / "RESOURCE"
    base_price = Column(Integer, default=0)
    current_bid = Column(Integer, default=0)
    highest_bidder_id = Column(Integer, ForeignKey("companies.id", ondelete="SET NULL"), nullable=True)
    is_active = Column(Boolean, default=False)
    end_time = Column(DateTime, nullable=True)

    highest_bidder = relationship("Company")

class PitchScore(Base):
    __tablename__ = "pitch_scores"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    judge_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    innovation = Column(Integer, default=0)
    feasibility = Column(Integer, default=0)
    scalability = Column(Integer, default=0)
    presentation = Column(Integer, default=0)
    strategy = Column(Integer, default=0)

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    actor_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    action_type = Column(String, nullable=False)
    target_type = Column(String, nullable=True)
    target_id = Column(Integer, nullable=True)
    payload_json = Column(String, nullable=True)

class Announcement(Base):
    __tablename__ = "announcements"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    message = Column(String, nullable=False)
    priority = Column(String, default="NORMAL")  # "HIGH", "NORMAL"
    created_at = Column(DateTime, default=datetime.utcnow)
    expires_at = Column(DateTime, nullable=True)

class CompanySnapshot(Base):
    __tablename__ = "company_snapshots"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    phase = Column(SqlEnum(EventPhase), nullable=False)
    coins = Column(Integer, nullable=False)
    valuation = Column(Integer, nullable=False)
    innovation_score = Column(Integer, nullable=False)
    market_score = Column(Integer, nullable=False)
    technical_score = Column(Integer, nullable=False)
    pitch_score = Column(Integer, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
