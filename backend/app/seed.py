from datetime import datetime, timedelta
from .database import engine, SessionLocal, Base
from .models import GameConfig, User, UserRole, Resource, EventPhase, EmployeeTier
from .auth import get_password_hash

def seed_db():
    print("Initializing database tables...")
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # 1. Initialize Game Configuration if empty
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
            print("Seeded default GameConfig.")

        # 2. Seed Default Admin User
        admin = db.query(User).filter(User.email == "admin@runway.com").first()
        if not admin:
            admin = User(
                name="Head Organizer",
                email="admin@runway.com",
                password_hash=get_password_hash("admin123"),
                role=UserRole.ADMIN,
                skills={"Leadership": 5, "Finance": 5, "Public Speaking": 5},
                tier=EmployeeTier.EXPERT,
                hired=False
            )
            db.add(admin)
            print("Seeded Admin user (admin@runway.com / admin123).")

        # 3. Seed Default Judges
        for i in range(1, 4):
            judge_email = f"judge{i}@runway.com"
            judge = db.query(User).filter(User.email == judge_email).first()
            if not judge:
                judge = User(
                    name=f"Venture Investor {i}",
                    email=judge_email,
                    password_hash=get_password_hash(f"judge{i}123"),
                    role=UserRole.JUDGE,
                    skills={"Finance": 5, "Marketing": 5, "Leadership": 5},
                    tier=EmployeeTier.EXPERT,
                    hired=False
                )
                db.add(judge)
                print(f"Seeded Judge user ({judge_email} / judge{i}123).")

        # 4. Seed Pre-Defined Resources (Ideas and Infrastructure)
        predefined_resources = [
            # Startup Ideas
            {"name": "AI Tutor Idea", "category": "IDEA", "value": 100, "effect_type": "INNOVATION", "effect_amount": 5},
            {"name": "Smart Traffic Idea", "category": "IDEA", "value": 150, "effect_type": "INNOVATION", "effect_amount": 8},
            {"name": "AgriTech AI Idea", "category": "IDEA", "value": 200, "effect_type": "INNOVATION", "effect_amount": 10},
            {"name": "Health AI Idea", "category": "IDEA", "value": 250, "effect_type": "INNOVATION", "effect_amount": 12},
            {"name": "Drone Logistics Idea", "category": "IDEA", "value": 300, "effect_type": "INNOVATION", "effect_amount": 15},
            {"name": "Campus Assistant Idea", "category": "IDEA", "value": 150, "effect_type": "INNOVATION", "effect_amount": 8},
            
            # Asset Resources
            {"name": "GPU Cluster", "category": "INFRASTRUCTURE", "value": 150, "effect_type": "TECHNICAL", "effect_amount": 10},
            {"name": "Cloud Credits", "category": "INFRASTRUCTURE", "value": 100, "effect_type": "TECHNICAL", "effect_amount": 5},
            {"name": "Marketing Agency", "category": "MARKETING", "value": 100, "effect_type": "MARKET", "effect_amount": 10},
            {"name": "Patent Lawyer", "category": "LEGAL", "value": 80, "effect_type": "INNOVATION", "effect_amount": 5},
            {"name": "Investor Mentor", "category": "MENTORSHIP", "value": 120, "effect_type": "PITCH", "effect_amount": 10},
        ]

        for res_data in predefined_resources:
            exists = db.query(Resource).filter(Resource.name == res_data["name"]).first()
            if not exists:
                res = Resource(
                    name=res_data["name"],
                    category=res_data["category"],
                    value=res_data["value"],
                    effect_type=res_data["effect_type"],
                    effect_amount=res_data["effect_amount"],
                    owner_company_id=None
                )
                db.add(res)
                print(f"Seeded Resource: {res_data['name']}")

        db.commit()
        print("Database seeding completed successfully.")
    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed_db()
