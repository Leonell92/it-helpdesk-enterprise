from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.models import Department, User, UserRole


def run():
    db = SessionLocal()
    if db.query(User).count() > 0:
        print("Seed already exists.")
        return

    it_dept = Department(name="IT Operations", description="Internal IT support")
    security_dept = Department(name="Security", description="Security operations")
    db.add_all([it_dept, security_dept])
    db.flush()

    users = [
        User(
            full_name="Admin User",
            email="admin@company.com",
            hashed_password=hash_password("Admin@123"),
            role=UserRole.admin,
            department_id=it_dept.id,
        ),
        User(
            full_name="Support Agent",
            email="agent@company.com",
            hashed_password=hash_password("Agent@123"),
            role=UserRole.support,
            department_id=it_dept.id,
        ),
        User(
            full_name="Employee User",
            email="employee@company.com",
            hashed_password=hash_password("Employee@123"),
            role=UserRole.employee,
            department_id=security_dept.id,
        ),
    ]
    db.add_all(users)
    db.commit()
    print("Seed complete. Demo users created.")


if __name__ == "__main__":
    run()
