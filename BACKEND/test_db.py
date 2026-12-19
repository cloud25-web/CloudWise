from database import create_tables

try:
    create_tables()
    print("Scenarios table created successfully!")

except Exception as e:
    print("Error:", e)