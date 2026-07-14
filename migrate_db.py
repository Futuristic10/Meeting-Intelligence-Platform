import sqlite3
import os

db_path = os.path.join(os.path.dirname(__file__), 'backend', 'data', 'meetingmind.db')
if not os.path.exists(db_path):
    print("Database not found at:", db_path)
    exit(1)

conn = sqlite3.connect(db_path)
cursor = conn.cursor()

try:
    cursor.execute("ALTER TABLE user ADD COLUMN full_name VARCHAR;")
    print("Column full_name added to user table.")
except sqlite3.OperationalError as e:
    print("OperationalError:", e)

conn.commit()
conn.close()
