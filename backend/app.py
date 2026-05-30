# ================= IMPORTS =================
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import sqlite3
import os

# ================= APP CONFIG =================
app = Flask(__name__, static_folder="../frontend", static_url_path="")
CORS(app)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "solar.db")

# ================= DATABASE =================
def get_db():
    return sqlite3.connect(DB_PATH)

def table_columns(cursor, table_name):
    cursor.execute(f"PRAGMA table_info({table_name})")
    return [row[1] for row in cursor.fetchall()]

def init_db():
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        first_name TEXT,
        last_name TEXT,
        email TEXT UNIQUE,
        password TEXT
    )
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS simulations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT,
        angle REAL,
        temperature REAL,
        loss REAL,
        sunlight REAL,
        fixed_eff REAL,
        ai_eff REAL,
        fixed_power REAL,
        ai_power REAL,
        fixed_energy REAL,
        ai_energy REAL,
        gain REAL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS estimations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT,
        type TEXT,
        area REAL,
        unit TEXT,
        bill REAL,
        panel_w INTEGER,
        location_text TEXT,
        location_value REAL,
        required_kw REAL,
        possible_kw REAL,
        final_kw REAL,
        panel_cost REAL,
        inv_cost REAL,
        inst_cost REAL,
        labour_cost REAL,
        total_cost REAL,
        subsidy REAL,
        final_cost REAL,
        panel_count INTEGER,
        cost_per_kw REAL,
        monthly REAL,
        annual REAL,
        saving REAL,
        payback REAL,
        lifetime REAL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    sim_columns = table_columns(cursor, 'simulations')
    for col_def in [
        'fixed_eff REAL',
        'ai_eff REAL',
        'fixed_power REAL',
        'ai_power REAL',
        'fixed_energy REAL',
        'ai_energy REAL',
        'gain REAL'
    ]:
        col_name = col_def.split()[0]
        if col_name not in sim_columns:
            cursor.execute(f"ALTER TABLE simulations ADD COLUMN {col_def}")

    est_columns = table_columns(cursor, 'estimations')
    for col_def in [
        'type TEXT',
        'area REAL',
        'unit TEXT',
        'bill REAL',
        'panel_w INTEGER',
        'location_text TEXT',
        'location_value REAL',
        'required_kw REAL',
        'possible_kw REAL',
        'final_kw REAL',
        'panel_cost REAL',
        'inv_cost REAL',
        'inst_cost REAL',
        'labour_cost REAL',
        'total_cost REAL',
        'subsidy REAL',
        'final_cost REAL',
        'panel_count INTEGER',
        'cost_per_kw REAL',
        'monthly REAL',
        'annual REAL',
        'saving REAL',
        'payback REAL',
        'lifetime REAL'
    ]:
        col_name = col_def.split()[0]
        if col_name not in est_columns:
            cursor.execute(f"ALTER TABLE estimations ADD COLUMN {col_def}")

    conn.commit()
    conn.close()

init_db()

def rows_to_dicts(cursor, rows):
    columns = [col[0] for col in cursor.description]
    return [dict(zip(columns, row)) for row in rows]

# ================= SERVE FRONTEND =================
@app.route("/")
def serve_login():
    return send_from_directory("../frontend/html", "login.html")

@app.route("/html/<path:filename>")
def serve_html(filename):
    return send_from_directory("../frontend/html", filename)

@app.route("/css/<path:filename>")
def serve_css(filename):
    return send_from_directory("../frontend/css", filename)

@app.route("/js/<path:filename>")
def serve_js(filename):
    return send_from_directory("../frontend/js", filename)

@app.route("/assets/<path:filename>")
def serve_assets(filename):
    return send_from_directory("../frontend/assets", filename)

# ================= SIGNUP =================
@app.route("/api/signup", methods=["POST"])
def signup():
    try:
        data = request.get_json()

        first_name = data.get("first_name")
        last_name = data.get("last_name")
        email = data.get("email")
        password = data.get("password")

        if not first_name or not last_name or not email or not password:
            return jsonify({"success": False, "message": "All fields required"})

        conn = get_db()
        cursor = conn.cursor()

        cursor.execute(
            "INSERT INTO users (first_name, last_name, email, password) VALUES (?, ?, ?, ?)",
            (first_name, last_name, email, password)
        )

        conn.commit()
        conn.close()

        return jsonify({"success": True})

    except sqlite3.IntegrityError:
        return jsonify({"success": False, "message": "Email already exists"})

    except Exception as e:
        print("Signup Error:", e)
        return jsonify({"success": False, "message": "Server error"})

# ================= LOGIN =================
@app.route("/api/login", methods=["POST"])
def login():
    try:
        data = request.get_json()

        email = data.get("email")
        password = data.get("password")

        conn = get_db()
        cursor = conn.cursor()

        # STEP 1: check if user exists
        cursor.execute(
            "SELECT id, first_name, last_name, email, password FROM users WHERE email=?",
            (email,)
        )

        user = cursor.fetchone()
        conn.close()

        if not user:
            return jsonify({
                "success": False,
                "message": "Account not found. Please sign up."
            })

        # STEP 2: check password
        if user[4] != password:
            return jsonify({
                "success": False,
                "message": "Incorrect password. Try again."
            })

        # SUCCESS LOGIN
        return jsonify({
            "success": True,
            "user": {
                "id": user[0],
                "first_name": user[1],
                "last_name": user[2],
                "email": user[3]
            }
        })

    except Exception as e:
        print("Login Error:", e)
        return jsonify({
            "success": False,
            "message": "Server error"
        })

# ================= SIMULATION =================
@app.route("/api/save-simulation", methods=["POST"])
def save_simulation():
    try:
        data = request.get_json()

        conn = get_db()
        cursor = conn.cursor()

        cursor.execute("""
        INSERT INTO simulations (
            email, angle, temperature, loss, sunlight,
            fixed_eff, ai_eff, fixed_power, ai_power,
            fixed_energy, ai_energy, gain
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            data.get("email"),
            data.get("angle"),
            data.get("temperature"),
            data.get("loss"),
            data.get("sunlight"),
            data.get("fixed_eff"),
            data.get("ai_eff"),
            data.get("fixed_power"),
            data.get("ai_power"),
            data.get("fixed_energy"),
            data.get("ai_energy"),
            data.get("gain")
        ))

        conn.commit()
        conn.close()

        return jsonify({"success": True})

    except Exception as e:
        print("Simulation Error:", e)
        return jsonify({"success": False})

# ================= ESTIMATION =================
@app.route("/api/save-estimation", methods=["POST"])
def save_estimation():
    try:
        data = request.get_json()

        conn = get_db()
        cursor = conn.cursor()

        cursor.execute("""
        INSERT INTO estimations (
            email, type, area, unit, bill, panel_w,
            location_text, location_value, required_kw,
            possible_kw, final_kw, panel_cost, inv_cost,
            inst_cost, labour_cost, total_cost, subsidy,
            final_cost, panel_count, cost_per_kw, monthly,
            annual, saving, payback, lifetime
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            data.get("email"),
            data.get("type"),
            data.get("area"),
            data.get("unit"),
            data.get("bill"),
            data.get("panel_w"),
            data.get("location_text"),
            data.get("location_value"),
            data.get("required_kw"),
            data.get("possible_kw"),
            data.get("final_kw"),
            data.get("panel_cost"),
            data.get("inv_cost"),
            data.get("inst_cost"),
            data.get("labour_cost"),
            data.get("total_cost"),
            data.get("subsidy"),
            data.get("final_cost"),
            data.get("panel_count"),
            data.get("cost_per_kw"),
            data.get("monthly"),
            data.get("annual"),
            data.get("saving"),
            data.get("payback"),
            data.get("lifetime")
        ))

        conn.commit()
        conn.close()

        return jsonify({"success": True})

    except Exception as e:
        print("Estimation Error:", e)
        return jsonify({"success": False})

# ================= CLEAR SIMULATIONS =================
@app.route("/api/clear-simulations", methods=["POST"])
def clear_simulations():
    try:
        data = request.get_json()
        email = data.get("email")

        if not email:
            return jsonify({"success": False, "message": "Email required"})

        conn = get_db()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM simulations WHERE email=?", (email,))
        conn.commit()
        conn.close()

        return jsonify({"success": True})
    except Exception as e:
        print("Clear Simulations Error:", e)
        return jsonify({"success": False})

# ================= CLEAR ESTIMATIONS =================
@app.route("/api/clear-estimations", methods=["POST"])
def clear_estimations():
    try:
        data = request.get_json()
        email = data.get("email")

        if not email:
            return jsonify({"success": False, "message": "Email required"})

        conn = get_db()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM estimations WHERE email=?", (email,))
        conn.commit()
        conn.close()

        return jsonify({"success": True})
    except Exception as e:
        print("Clear Estimations Error:", e)
        return jsonify({"success": False})

# ================= RESET PASSWORD =================
@app.route("/api/reset-password", methods=["POST"])
def reset_password():
    try:
        data = request.get_json()

        email = data.get("email")
        password = data.get("password")

        if not email or not password:
            return jsonify({"success": False, "message": "All fields required"})

        conn = get_db()
        cursor = conn.cursor()

        # check user exists
        cursor.execute("SELECT * FROM users WHERE email=?", (email,))
        user = cursor.fetchone()

        if not user:
            return jsonify({"success": False, "message": "Email not registered"})

        # update password
        cursor.execute(
            "UPDATE users SET password=? WHERE email=?",
            (password, email)
        )

        conn.commit()
        conn.close()

        return jsonify({"success": True})

    except Exception as e:
        print("RESET ERROR:", e)
        return jsonify({"success": False, "message": "Server error"})

# ================= GET SIMULATIONS =================
@app.route("/api/get-simulations", methods=["POST"])
def get_simulations():
    try:
        data = request.get_json()
        email = data.get("email")

        if not email:
            return jsonify({"success": False, "message": "Email required"})

        conn = get_db()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT id, angle, temperature, loss, sunlight,
                   fixed_eff, ai_eff, fixed_power, ai_power,
                   fixed_energy, ai_energy, gain, created_at
            FROM simulations
            WHERE email=?
            ORDER BY created_at DESC
        """, (email,))

        rows = cursor.fetchall()
        data = rows_to_dicts(cursor, rows)
        conn.close()

        return jsonify({
            "success": True,
            "count": len(rows),
            "data": data
        })

    except Exception as e:
        print("GET SIM ERROR:", e)
        return jsonify({"success": False})


# ================= GET ESTIMATIONS =================
@app.route("/api/get-estimations", methods=["POST"])
def get_estimations():
    try:
        data = request.get_json()
        email = data.get("email")

        if not email:
            return jsonify({"success": False, "message": "Email required"})

        conn = get_db()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT id, type, area, unit, bill, panel_w,
                   location_text, location_value, required_kw,
                   possible_kw, final_kw, panel_cost, inv_cost,
                   inst_cost, labour_cost, total_cost, subsidy,
                   final_cost, panel_count, cost_per_kw, monthly,
                   annual, saving, payback, lifetime, created_at
            FROM estimations
            WHERE email=?
            ORDER BY created_at DESC
        """, (email,))

        rows = cursor.fetchall()
        data = rows_to_dicts(cursor, rows)
        conn.close()

        return jsonify({
            "success": True,
            "count": len(rows),
            "data": data
        })

    except Exception as e:
        print("GET EST ERROR:", e)
        return jsonify({"success": False})

# ================= NOTIFICATIONS =================
@app.route("/api/get-subsidy-info", methods=["POST"])
def get_subsidy_info():
    try:
        data = request.get_json()
        email = data.get("email")
        if not email:
            return jsonify({"success": False, "message": "Email required"})

        conn = get_db()
        cursor = conn.cursor()
        cursor.execute("""
            SELECT subsidy, final_cost, total_cost, panel_count, created_at, location_text
            FROM estimations
            WHERE email=?
            ORDER BY created_at DESC
            LIMIT 1
        """, (email,))
        row = cursor.fetchone()
        conn.close()

        if not row:
            return jsonify({"success": True, "message": "No estimation data yet. Run an estimate to receive subsidy updates."})

        subsidy, final_cost, total_cost, panel_count, created_at, location_text = row
        subsidy = float(subsidy or 0)
        final_cost = float(final_cost or 0)
        total_cost = float(total_cost or 0)
        panel_count = int(panel_count or 0)
        location_text = location_text or "your location"

        if subsidy <= 0:
            message = "No government subsidy was applied in your latest estimate yet. Try updating your estimate for the latest subsidy rates."
        else:
            percent = round((subsidy / total_cost) * 100, 1) if total_cost > 0 else 0
            message = (
                f"Latest subsidy: ₹{int(subsidy):,} ({percent}% savings) on your most recent estimate for {location_text}. "
                f"Estimated final cost is ₹{int(final_cost):,}."
            )

        return jsonify({"success": True, "message": message})

    except Exception as e:
        print("SUBSIDY INFO ERROR:", e)
        return jsonify({"success": False, "message": "Failed to load subsidy info"})


@app.route("/api/get-price-alert", methods=["POST"])
def get_price_alert():
    try:
        data = request.get_json()
        email = data.get("email")
        if not email:
            return jsonify({"success": False, "message": "Email required"})

        conn = get_db()
        cursor = conn.cursor()
        cursor.execute("""
            SELECT final_cost, cost_per_kw, panel_count, created_at
            FROM estimations
            WHERE email=?
            ORDER BY created_at DESC
            LIMIT 1
        """, (email,))
        row = cursor.fetchone()
        conn.close()

        if not row:
            return jsonify({"success": True, "message": "No pricing estimate available yet. Run an estimation to receive price alerts."})

        final_cost, cost_per_kw, panel_count, created_at = row
        final_cost = float(final_cost or 0)
        cost_per_kw = float(cost_per_kw or 0)
        panel_count = int(panel_count or 0)

        if cost_per_kw > 0:
            message = (
                f"Latest estimated system cost is ₹{int(final_cost):,} with about ₹{int(cost_per_kw):,} per kW. "
                f"Solar panel prices are trending upward, so consider reviewing your energy plan soon."
            )
        else:
            message = "Your latest estimate did not include per-kW pricing. Run another estimate to get detailed price alerts."

        return jsonify({"success": True, "message": message})

    except Exception as e:
        print("PRICE ALERT ERROR:", e)
        return jsonify({"success": False, "message": "Failed to load price alert"})


@app.route("/api/get-weekly-summary", methods=["POST"])
def get_weekly_summary():
    try:
        data = request.get_json()
        email = data.get("email")
        if not email:
            return jsonify({"success": False, "message": "Email required"})

        conn = get_db()
        cursor = conn.cursor()
        cursor.execute("""
            SELECT COUNT(*) FROM simulations
            WHERE email=? AND created_at >= datetime('now', '-7 days')
        """, (email,))
        sim_count = cursor.fetchone()[0] or 0

        cursor.execute("""
            SELECT COUNT(*) FROM estimations
            WHERE email=? AND created_at >= datetime('now', '-7 days')
        """, (email,))
        est_count = cursor.fetchone()[0] or 0

        cursor.execute("""
            SELECT final_cost FROM estimations
            WHERE email=?
            ORDER BY created_at DESC
            LIMIT 1
        """, (email,))
        last = cursor.fetchone()
        last_cost = float(last[0]) if last and last[0] else 0
        conn.close()

        if sim_count + est_count == 0:
            message = "No activity this week yet. Run a simulation or estimation to start your solar tracking journey."
        else:
            message = (
                f"This week you ran {sim_count} simulation(s) and {est_count} estimation(s). "
                f"Your latest system estimate is ₹{int(last_cost):,}. Keep going for better solar performance!"
            )

        return jsonify({"success": True, "message": message})

    except Exception as e:
        print("WEEKLY SUMMARY ERROR:", e)
        return jsonify({"success": False, "message": "Failed to load weekly summary"})


# ================= RUN =================
if __name__ == "__main__":
    print("🚀 Server running at http://127.0.0.1:5000")
    app.run(debug=True)
