import os
import re
import sys
import json
import datetime
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

# Dynamic optional MySQL connector import (prevents IDE/Pyrefly missing-import errors)
mysql_connector = None
try:
    import importlib
    mysql_connector = importlib.import_module('mysql.connector')
    HAS_MYSQL = True
except (ImportError, ModuleNotFoundError):
    HAS_MYSQL = False

import sqlite3

app = Flask(__name__)
CORS(app)

DB_CONFIG = {
    'host': os.environ.get('MYSQL_HOST', 'localhost'),
    'user': os.environ.get('MYSQL_USER', 'root'),
    'password': os.environ.get('MYSQL_PASSWORD', 'root'),
    'database': os.environ.get('MYSQL_DATABASE', 'aura_salon_db')
}

SQLITE_PATH = os.path.join(os.path.dirname(__file__), 'aura_salon_local.db')

def get_db_connection():
    """Tries connecting to MySQL, otherwise falls back to local SQLite"""
    if HAS_MYSQL and mysql_connector is not None:
        try:
            conn = mysql_connector.connect(**DB_CONFIG)
            if conn.is_connected():
                return conn, 'mysql'
        except Exception:
            pass
    
    # SQLite fallback
    conn = sqlite3.connect(SQLITE_PATH)
    conn.row_factory = sqlite3.Row
    return conn, 'sqlite'

def init_tables():
    """Initializes tables in either MySQL or SQLite"""
    conn, engine = get_db_connection()
    cursor = conn.cursor()

    if engine == 'mysql':
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS customers (
            id VARCHAR(50) PRIMARY KEY,
            name VARCHAR(150) NOT NULL,
            phone VARCHAR(20) NOT NULL,
            tier VARCHAR(50) DEFAULT 'Member',
            total_spent DECIMAL(10,2) DEFAULT 0,
            visits_count INT DEFAULT 1,
            notes TEXT,
            created_at VARCHAR(50),
            last_visit VARCHAR(50)
        );
        """)
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS appointments (
            id VARCHAR(50) PRIMARY KEY,
            booking_ref VARCHAR(100) NOT NULL,
            customer_id VARCHAR(50),
            customer_name VARCHAR(150) NOT NULL,
            customer_phone VARCHAR(20) NOT NULL,
            customer_email VARCHAR(100),
            service_name TEXT,
            service_price DECIMAL(10,2),
            service_duration INT,
            staff_id VARCHAR(50),
            staff_name VARCHAR(100),
            date VARCHAR(20),
            start_time VARCHAR(20),
            end_time VARCHAR(20),
            status VARCHAR(50) DEFAULT 'confirmed',
            payment_status VARCHAR(50) DEFAULT 'pending',
            notes TEXT,
            source VARCHAR(50) DEFAULT 'qr_self_service',
            created_at VARCHAR(50)
        );
        """)
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS face_templates (
            staff_id VARCHAR(50) PRIMARY KEY,
            staff_name VARCHAR(150),
            embedding_json LONGTEXT,
            embeddings_json LONGTEXT,
            photo LONGTEXT,
            angles_count INT DEFAULT 1,
            model_version VARCHAR(80),
            registration_status VARCHAR(30) DEFAULT 'ACTIVE',
            registered_at VARCHAR(50)
        );
        """)
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS attendance_records (
            attendance_id VARCHAR(100) PRIMARY KEY,
            staff_id VARCHAR(50) NOT NULL,
            staff_name VARCHAR(150),
            date VARCHAR(20) NOT NULL,
            shift_id VARCHAR(50),
            status VARCHAR(50),
            check_in VARCHAR(20),
            check_out VARCHAR(20),
            total_working_hours VARCHAR(20),
            face_verified TINYINT(1) DEFAULT 1,
            liveness_verified TINYINT(1) DEFAULT 1,
            similarity_score DECIMAL(5,2),
            face_recognition_result VARCHAR(100),
            latitude DECIMAL(10,6),
            longitude DECIMAL(10,6),
            accuracy DECIMAL(10,2),
            salon_distance DECIMAL(10,2),
            notes TEXT,
            updated_at VARCHAR(50)
        );
        """)
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS attendance_logs (
            id VARCHAR(100) PRIMARY KEY,
            attendance_id VARCHAR(100),
            staff_id VARCHAR(50) NOT NULL,
            staff_name VARCHAR(150),
            date VARCHAR(20),
            shift_id VARCHAR(50),
            action_type VARCHAR(20),
            time VARCHAR(20),
            status VARCHAR(50),
            face_recognition_result VARCHAR(100),
            salon_distance DECIMAL(10,2),
            latitude DECIMAL(10,6),
            longitude DECIMAL(10,6),
            similarity_score DECIMAL(5,2),
            timestamp VARCHAR(50)
        );
        """)
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS invoices (
            id VARCHAR(80) PRIMARY KEY,
            invoice_number VARCHAR(100),
            data_json LONGTEXT,
            created_at VARCHAR(50)
        );
        """)
    else:
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS customers (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            phone TEXT NOT NULL,
            tier TEXT DEFAULT 'Member',
            total_spent REAL DEFAULT 0,
            visits_count INTEGER DEFAULT 1,
            notes TEXT,
            created_at TEXT,
            last_visit TEXT
        );
        """)
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS appointments (
            id TEXT PRIMARY KEY,
            booking_ref TEXT NOT NULL,
            customer_id TEXT,
            customer_name TEXT NOT NULL,
            customer_phone TEXT NOT NULL,
            customer_email TEXT,
            service_name TEXT,
            service_price REAL,
            service_duration INTEGER,
            staff_id TEXT,
            staff_name TEXT,
            date TEXT,
            start_time TEXT,
            end_time TEXT,
            status TEXT DEFAULT 'confirmed',
            payment_status TEXT DEFAULT 'pending',
            notes TEXT,
            source TEXT DEFAULT 'qr_self_service',
            created_at TEXT
        );
        """)
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS face_templates (
            staff_id TEXT PRIMARY KEY,
            staff_name TEXT,
            embedding_json TEXT,
            embeddings_json TEXT,
            photo TEXT,
            angles_count INTEGER DEFAULT 1,
            model_version TEXT,
            registration_status TEXT DEFAULT 'ACTIVE',
            registered_at TEXT
        );
        """)
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS attendance_records (
            attendance_id TEXT PRIMARY KEY,
            staff_id TEXT NOT NULL,
            staff_name TEXT,
            date TEXT NOT NULL,
            shift_id TEXT,
            status TEXT,
            check_in TEXT,
            check_out TEXT,
            total_working_hours TEXT,
            face_verified INTEGER DEFAULT 1,
            liveness_verified INTEGER DEFAULT 1,
            similarity_score REAL,
            face_recognition_result TEXT,
            latitude REAL,
            longitude REAL,
            accuracy REAL,
            salon_distance REAL,
            notes TEXT,
            updated_at TEXT
        );
        """)
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS attendance_logs (
            id TEXT PRIMARY KEY,
            attendance_id TEXT,
            staff_id TEXT NOT NULL,
            staff_name TEXT,
            date TEXT,
            shift_id TEXT,
            action_type TEXT,
            time TEXT,
            status TEXT,
            face_recognition_result TEXT,
            salon_distance REAL,
            latitude REAL,
            longitude REAL,
            similarity_score REAL,
            timestamp TEXT
        );
        """)
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS invoices (
            id TEXT PRIMARY KEY,
            invoice_number TEXT,
            data_json TEXT,
            created_at TEXT
        );
        """)

    conn.commit()
    cursor.close()
    conn.close()

# Initialize tables on boot
try:
    init_tables()
except Exception as e:
    print("Table initialization notice:", e)

@app.route('/api/health', methods=['GET'])
def health():
    _, engine = get_db_connection()
    return jsonify({
        'status': 'online',
        'backend': 'Python Flask',
        'database_engine': engine,
        'features': ['qr', 'attendance'],
        'timestamp': datetime.datetime.now().isoformat()
    })

def normalize_phone_10(phone):
    digits = re.sub(r'[^0-9]', '', str(phone or ''))
    return digits[-10:] if len(digits) >= 10 else digits

def upsert_invoice_row(cursor, engine, inv):
    if not inv or not inv.get('id'):
        return
    inv_id = inv['id']
    inv_num = inv.get('invoiceNumber', '')
    created_at = inv.get('createdAt') or inv.get('date') or datetime.datetime.now().isoformat()
    payload_json = json.dumps(inv)
    if engine == 'mysql':
        cursor.execute("""
            INSERT INTO invoices (id, invoice_number, data_json, created_at)
            VALUES (%s, %s, %s, %s)
            ON DUPLICATE KEY UPDATE invoice_number=VALUES(invoice_number), data_json=VALUES(data_json)
        """, (inv_id, inv_num, payload_json, created_at))
    else:
        cursor.execute("""
            INSERT OR REPLACE INTO invoices (id, invoice_number, data_json, created_at)
            VALUES (?, ?, ?, ?)
        """, (inv_id, inv_num, payload_json, created_at))

# --- QR BOOKING & CUSTOMER CREATION (PUBLIC & ADMIN) ---
@app.route('/api/qr/book', methods=['POST'])
@app.route('/api/sync/booking', methods=['POST'])
def handle_booking():
    data = request.json or {}
    inv = None

    # Check if incoming format is payload { customer, appointment } or direct QR booking
    if 'customer' in data or 'appointment' in data:
        cust = dict(data.get('customer') or {})
        apt = dict(data.get('appointment') or {})
        inv = dict(data['invoice']) if isinstance(data.get('invoice'), dict) else None
        booking_amount = float(
            data.get('bookingAmount')
            if data.get('bookingAmount') is not None
            else (apt.get('servicePrice') if apt else 0) or 0
        )
    else:
        # Construct from direct QR booking request
        services = data.get('selectedServices', [])
        total_price = sum(float(s.get('price', 0)) for s in services)
        total_duration = sum(int(s.get('duration', 0)) for s in services)
        service_names = " + ".join([s.get('name', '') for s in services])
        today_str = data.get('date') or datetime.date.today().isoformat()
        booking_amount = total_price

        clean_phone = re.sub(r'[^0-9]', '', str(data.get('customerPhone', '')))
        cust_id = f"cst-{int(datetime.datetime.now().timestamp()*1000)}"
        apt_id = f"apt-{int(datetime.datetime.now().timestamp()*1000)}"
        booking_ref = f"AUR-QR-{datetime.datetime.now().strftime('%Y%m%d%H%M')}"

        tier = 'Platinum VIP' if total_price >= 50000 else ('Gold' if total_price >= 25000 else ('Silver' if total_price >= 10000 else 'Member'))

        cust = {
            'id': cust_id,
            'name': data.get('customerName', '').strip(),
            'phone': data.get('customerPhone', '').strip() or clean_phone,
            'tier': tier,
            'totalSpent': total_price,
            'visitsCount': 1,
            'notes': data.get('notes', 'QR Self-Service Booking'),
            'createdAt': today_str,
            'lastVisit': today_str
        }

        apt = {
            'id': apt_id,
            'bookingRef': booking_ref,
            'customerId': cust_id,
            'customerName': data.get('customerName', '').strip(),
            'customerPhone': data.get('customerPhone', '').strip() or clean_phone,
            'customerEmail': data.get('customerEmail', ''),
            'serviceName': service_names,
            'servicePrice': total_price,
            'serviceDuration': total_duration,
            'staffId': data.get('staffId', 'any'),
            'staffName': data.get('staffName', 'Assigned Stylist'),
            'date': today_str,
            'startTime': data.get('startTime', '10:00'),
            'endTime': data.get('endTime', '11:00'),
            'status': 'confirmed',
            'paymentStatus': 'pending',
            'notes': data.get('notes', ''),
            'source': 'qr_self_service',
            'createdAt': datetime.datetime.now().isoformat()
        }

    conn, engine = get_db_connection()
    cursor = conn.cursor()

    try:
        # Save or update Customer in Database
        raw_phone = (cust.get('phone') if cust else '') or (apt.get('customerPhone') if apt else '')
        clean_p = normalize_phone_10(raw_phone)
        if not cust and apt and raw_phone:
            today_str = apt.get('date') or datetime.date.today().isoformat()
            cust = {
                'id': apt.get('customerId') or f"cst-{int(datetime.datetime.now().timestamp()*1000)}",
                'name': (apt.get('customerName') or '').strip() or 'Guest',
                'phone': raw_phone.strip(),
                'tier': 'Member',
                'totalSpent': booking_amount,
                'visitsCount': 1,
                'notes': apt.get('notes') or 'QR Self-Service Booking',
                'createdAt': today_str,
                'lastVisit': today_str
            }

        if cust and raw_phone:
            row = None
            cursor.execute("SELECT id, name, phone, visits_count, total_spent, notes, created_at, last_visit FROM customers")
            for cand in cursor.fetchall():
                cand_phone_10 = normalize_phone_10(cand[2])
                if (clean_p and cand_phone_10 == clean_p) or (cust.get('id') and cand[0] == cust.get('id')):
                    row = cand
                    break

            if row:
                existing_id = row[0]
                existing_name = (row[1] or '').strip() or (cust.get('name') or '').strip()
                existing_phone = row[2] or cust.get('phone')
                existing_visits = int(row[3] or 0) + 1
                existing_spend = float(row[4] or 0) + float(booking_amount or 0)
                if booking_amount == 0 and float(cust.get('totalSpent') or 0) > float(row[4] or 0):
                    existing_spend = float(cust.get('totalSpent') or 0)
                new_tier = 'Platinum VIP' if existing_spend >= 50000 else ('Gold' if existing_spend >= 25000 else ('Silver' if existing_spend >= 10000 else 'Member'))
                existing_notes = (row[5] or '').strip()
                incoming_notes = (cust.get('notes') or '').strip()
                merged_notes = existing_notes
                if incoming_notes and incoming_notes not in existing_notes:
                    merged_notes = f"{existing_notes} | {incoming_notes}" if existing_notes else incoming_notes
                last_visit = cust.get('lastVisit') or (apt.get('date') if apt else '') or row[7] or datetime.date.today().isoformat()

                if engine == 'mysql':
                    cursor.execute("""
                        UPDATE customers
                        SET name = %s, visits_count = %s, total_spent = %s, tier = %s, last_visit = %s, notes = %s
                        WHERE id = %s
                    """, (existing_name, existing_visits, existing_spend, new_tier, last_visit, merged_notes, existing_id))
                else:
                    cursor.execute("""
                        UPDATE customers
                        SET name = ?, visits_count = ?, total_spent = ?, tier = ?, last_visit = ?, notes = ?
                        WHERE id = ?
                    """, (existing_name, existing_visits, existing_spend, new_tier, last_visit, merged_notes, existing_id))

                cust = {
                    'id': existing_id,
                    'name': existing_name,
                    'phone': existing_phone,
                    'tier': new_tier,
                    'totalSpent': existing_spend,
                    'visitsCount': existing_visits,
                    'notes': merged_notes,
                    'createdAt': row[6] or cust.get('createdAt') or last_visit,
                    'lastVisit': last_visit
                }
                if apt:
                    apt['customerId'] = existing_id
                if inv:
                    inv['customerId'] = existing_id
            else:
                cust_id_val = cust.get('id') or f"cst-{int(datetime.datetime.now().timestamp()*1000)}"
                cust['id'] = cust_id_val
                if engine == 'mysql':
                    cursor.execute("""
                        INSERT INTO customers (id, name, phone, tier, total_spent, visits_count, notes, created_at, last_visit)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                        ON DUPLICATE KEY UPDATE name=VALUES(name), tier=VALUES(tier), total_spent=VALUES(total_spent), visits_count=VALUES(visits_count), last_visit=VALUES(last_visit), notes=VALUES(notes)
                    """, (cust_id_val, cust.get('name', 'Guest'), cust.get('phone', ''), cust.get('tier', 'Member'), cust.get('totalSpent', 0), cust.get('visitsCount', 1), cust.get('notes', ''), cust.get('createdAt', ''), cust.get('lastVisit', '')))
                else:
                    cursor.execute("""
                        INSERT OR REPLACE INTO customers (id, name, phone, tier, total_spent, visits_count, notes, created_at, last_visit)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """, (cust_id_val, cust.get('name', 'Guest'), cust.get('phone', ''), cust.get('tier', 'Member'), cust.get('totalSpent', 0), cust.get('visitsCount', 1), cust.get('notes', ''), cust.get('createdAt', ''), cust.get('lastVisit', '')))

        # Save Appointment
        if apt and apt.get('id'):
            SYNC_CACHE.setdefault('appointments_meta', {})[apt['id']] = {
                'serviceId': apt.get('serviceId', ''),
                'services': apt.get('services', []),
                'invoiceId': apt.get('invoiceId', '')
            }
            if engine == 'mysql':
                cursor.execute("""
                    INSERT INTO appointments (id, booking_ref, customer_id, customer_name, customer_phone, customer_email, service_name, service_price, service_duration, staff_id, staff_name, date, start_time, end_time, status, payment_status, notes, source, created_at)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    ON DUPLICATE KEY UPDATE status=VALUES(status), payment_status=VALUES(payment_status), notes=VALUES(notes)
                """, (apt['id'], apt.get('bookingRef', ''), apt.get('customerId', ''), apt.get('customerName', ''), apt.get('customerPhone', ''), apt.get('customerEmail', ''), apt.get('serviceName', ''), apt.get('servicePrice', 0), apt.get('serviceDuration', 0), apt.get('staffId', ''), apt.get('staffName', ''), apt.get('date', ''), apt.get('startTime', ''), apt.get('endTime', ''), apt.get('status', 'confirmed'), apt.get('paymentStatus', 'pending'), apt.get('notes', ''), apt.get('source', 'qr_self_service'), apt.get('createdAt', '')))
            else:
                cursor.execute("""
                    INSERT OR REPLACE INTO appointments (id, booking_ref, customer_id, customer_name, customer_phone, customer_email, service_name, service_price, service_duration, staff_id, staff_name, date, start_time, end_time, status, payment_status, notes, source, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (apt['id'], apt.get('bookingRef', ''), apt.get('customerId', ''), apt.get('customerName', ''), apt.get('customerPhone', ''), apt.get('customerEmail', ''), apt.get('serviceName', ''), apt.get('servicePrice', 0), apt.get('serviceDuration', 0), apt.get('staffId', ''), apt.get('staffName', ''), apt.get('date', ''), apt.get('startTime', ''), apt.get('endTime', ''), apt.get('status', 'confirmed'), apt.get('paymentStatus', 'pending'), apt.get('notes', ''), apt.get('source', 'qr_self_service'), apt.get('createdAt', '')))

        if inv and inv.get('id'):
            SYNC_CACHE['invoices'] = [inv] + [i for i in SYNC_CACHE['invoices'] if i.get('id') != inv.get('id')]
            upsert_invoice_row(cursor, engine, inv)

        conn.commit()
    except Exception as err:
        conn.rollback()
        cursor.close()
        conn.close()
        print("handle_booking error:", err)
        return jsonify({'error': str(err)}), 500

    cursor.close()
    conn.close()
    return jsonify({'success': True, 'customer': cust, 'appointment': apt, 'invoice': inv}), 201

DEFAULT_PRESENT_STAFF = [
    {
        'id': 'stf-2',
        'name': 'Priya Mukherjee',
        'role': 'Senior Balayage & Colour Master',
        'department': 'Colour Artistry & Balayage',
        'stationNumber': '1',
        'phone': '+91 98312 33445',
        'email': 'priya.m@aurasalon.in',
        'avatar': 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80',
        'assignedServiceIds': ['srv-1', 'srv-2', 'srv-3'],
        'rating': 4.98,
        'reviewsCount': 198,
        'workingHours': {'start': '11:00', 'end': '20:00'},
        'breakSchedule': {'start': '14:00', 'end': '15:00'},
        'weeklyOff': 1,
        'holidays': ['2026-11-25'],
        'isActive': True,
        'biometricConsent': True
    },
    {
        'id': 'stf-4',
        'name': 'Vikram Malhotra',
        'role': 'Senior Wellness & Spa Therapist',
        'department': 'Royal Spa & Wellness',
        'stationNumber': '2',
        'phone': '+91 98314 55667',
        'email': 'vikram.m@aurasalon.in',
        'avatar': 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
        'assignedServiceIds': ['srv-6', 'srv-7'],
        'rating': 4.90,
        'reviewsCount': 88,
        'workingHours': {'start': '12:00', 'end': '21:00'},
        'breakSchedule': {'start': '16:00', 'end': '17:00'},
        'weeklyOff': 4,
        'holidays': [],
        'isActive': True,
        'biometricConsent': True
    },
    {
        'id': 'stf-5',
        'name': 'Ananya Roy',
        'role': 'Haute Nail Artist & Bridal Stylist',
        'department': 'Nail Bar & Bridal Couture',
        'stationNumber': '3',
        'phone': '+91 98315 66778',
        'email': 'ananya.roy@aurasalon.in',
        'avatar': 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
        'assignedServiceIds': ['srv-8', 'srv-9', 'srv-10', 'srv-11'],
        'rating': 4.96,
        'reviewsCount': 165,
        'workingHours': {'start': '10:30', 'end': '19:30'},
        'breakSchedule': {'start': '13:30', 'end': '14:30'},
        'weeklyOff': 0,
        'holidays': [],
        'isActive': True,
        'biometricConsent': True
    },
    {
        'id': 'stf-new-1',
        'name': 'tfyugu',
        'role': 'Master Stylist',
        'department': 'Hair Couture & Styling',
        'stationNumber': '4',
        'phone': '+91 98300 00001',
        'email': 'tfyugu@aurasalon.in',
        'avatar': 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
        'assignedServiceIds': ['srv-1', 'srv-2', 'srv-3'],
        'rating': 5.0,
        'reviewsCount': 1,
        'workingHours': {'start': '10:00', 'end': '19:00'},
        'breakSchedule': {'start': '13:30', 'end': '14:30'},
        'weeklyOff': 2,
        'holidays': [],
        'isActive': True,
        'biometricConsent': True
    },
    {
        'id': 'stf-new-2',
        'name': 'ppppppppppppppppp',
        'role': 'Master Stylist',
        'department': 'Hair Couture & Styling',
        'stationNumber': '5',
        'phone': '+91 98300 00002',
        'email': 'p@aurasalon.in',
        'avatar': 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80',
        'assignedServiceIds': ['srv-1', 'srv-2', 'srv-3'],
        'rating': 5.0,
        'reviewsCount': 1,
        'workingHours': {'start': '10:00', 'end': '19:00'},
        'breakSchedule': {'start': '13:30', 'end': '14:30'},
        'weeklyOff': 3,
        'holidays': [],
        'isActive': True,
        'biometricConsent': True
    }
]

DEFAULT_CATEGORIES = [
    { 'id': 'cat-1', 'name': 'Hair Couture & Styling', 'icon': 'Scissors', 'description': 'Precision cuts, blowouts, and signature treatments tailored to your face silhouette.' },
    { 'id': 'cat-2', 'name': 'Colour Artistry & Balayage', 'icon': 'Palette', 'description': 'Bespoke European balayage, glossing, and chromatic dimensional highlights.' },
    { 'id': 'cat-3', 'name': 'Skin Rituals & Facials', 'icon': 'Sparkles', 'description': 'Clinical-grade facials, 24K gold illumination, and lymphatic drainage therapies.' },
    { 'id': 'cat-4', 'name': 'Royal Spa & Wellness', 'icon': 'Flower2', 'description': 'Holistic Ayurvedic abhyanga, Swedish restorative massage, and detox wraps.' },
    { 'id': 'cat-5', 'name': 'Bridal & Groom Exclusives', 'icon': 'Crown', 'description': 'Master bridal suites, couture makeup, and royal grooming packages.' },
    { 'id': 'cat-6', 'name': 'Nail Bar & Manicure Couture', 'icon': 'Hand', 'description': 'Russian manicures, BIAB builder gel, Haute nail art and luxury pedicures.' }
]

DEFAULT_SERVICES = [
    {
        'id': 'srv-1',
        'categoryId': 'cat-2',
        'name': 'Signature French Balayage & Chromatic Glaze',
        'duration': 150,
        'bufferTime': 15,
        'price': 6500,
        'isActive': True,
        'description': 'Hand-painted sun-kissed European balayage followed by a custom ammonia-free gloss toner, bond rebuilding treatment and diamond blowout.',
        'imageUrl': 'https://images.unsplash.com/photo-1560869713-7d0a29430803?auto=format&fit=crop&w=800&q=80',
        'popular': True
    },
    {
        'id': 'srv-2',
        'categoryId': 'cat-1',
        'name': 'Caviar Deep Reconstructing Hair Spa',
        'duration': 60,
        'bufferTime': 15,
        'price': 3800,
        'isActive': True,
        'description': 'Infused with biomimetic caviar pearls and hyaluronic acid to regenerate damaged hair fibres, restoring mirror shine and elasticity.',
        'imageUrl': 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80',
        'popular': True
    },
    {
        'id': 'srv-3',
        'categoryId': 'cat-1',
        'name': 'Precision Bespoke Haircut & Silk Blowout',
        'duration': 45,
        'bufferTime': 15,
        'price': 1800,
        'isActive': True,
        'description': 'Personalized consultation, sensory scalp massage, precision tailored cut and heat-protected silk blowout styling.',
        'imageUrl': 'https://images.unsplash.com/photo-1580618672591-eb180b1a973f?auto=format&fit=crop&w=800&q=80',
        'popular': True
    },
    {
        'id': 'srv-4',
        'categoryId': 'cat-3',
        'name': '24K Gold Imperial Illuminating Facial',
        'duration': 75,
        'bufferTime': 15,
        'price': 4500,
        'isActive': True,
        'description': 'Pure 24-karat gold leaf treatment combined with micro-current lifting and rose quartz lymphatic sculpt for red-carpet radiance.',
        'imageUrl': 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=800&q=80',
        'popular': True
    },
    {
        'id': 'srv-5',
        'categoryId': 'cat-3',
        'name': 'Hydra-Luxe Oxygen Infusion Therapy',
        'duration': 60,
        'bufferTime': 15,
        'price': 5200,
        'isActive': True,
        'description': 'Medical-grade vortex suction cleanses and exfoliates, followed by high-pressure hyperbaric oxygen infused with peptide serums.',
        'imageUrl': 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=800&q=80',
        'popular': False
    },
    {
        'id': 'srv-6',
        'categoryId': 'cat-4',
        'name': 'Royal Ayurvedic Abhyanga & Aromatherapy',
        'duration': 90,
        'bufferTime': 15,
        'price': 4200,
        'isActive': True,
        'description': 'Traditional full-body warm medicinal herb-oil massage synchronized by expert hands, ending with a fragrant steam session.',
        'imageUrl': 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=800&q=80',
        'popular': True
    },
    {
        'id': 'srv-7',
        'categoryId': 'cat-4',
        'name': 'Swedish Restorative Deep Tissue Massage',
        'duration': 60,
        'bufferTime': 15,
        'price': 3600,
        'isActive': True,
        'description': 'Targeted deep muscle pressure using eucalyptus and frankincense botanical oils to dissolve chronic tension and fatigue.',
        'imageUrl': 'https://images.unsplash.com/photo-1600334129128-685c5582fd35?auto=format&fit=crop&w=800&q=80',
        'popular': False
    },
    {
        'id': 'srv-8',
        'categoryId': 'cat-6',
        'name': 'Haute Couture BIAB Gel Extensions & Nail Art',
        'duration': 75,
        'bufferTime': 15,
        'price': 2800,
        'isActive': True,
        'description': 'Builder-in-a-bottle reinforcement with bespoke French ombré, chrome glazes or minimalist crystal embellishments.',
        'imageUrl': 'https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=800&q=80',
        'popular': True
    },
    {
        'id': 'srv-9',
        'categoryId': 'cat-6',
        'name': 'Russian Dry Pedicure & Paraffin Bath',
        'duration': 60,
        'bufferTime': 15,
        'price': 2200,
        'isActive': True,
        'description': 'E-file precision cuticle alignment, deep heel exfoliation, soothing warm botanical paraffin dip and long-lasting gel polish.',
        'imageUrl': 'https://images.unsplash.com/photo-1519014816548-bf5fe059798b?auto=format&fit=crop&w=800&q=80',
        'popular': False
    },
    {
        'id': 'srv-10',
        'categoryId': 'cat-5',
        'name': 'The Royal Bengal Bridal Radiance Package',
        'duration': 240,
        'bufferTime': 30,
        'price': 18500,
        'isActive': True,
        'description': 'All-inclusive pre-wedding sanctuary experience: Gold collagen facial, Kerastase hair ritual, full-body exfoliation, bridal nail couture and HD styling.',
        'imageUrl': 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80',
        'popular': True
    },
    {
        'id': 'srv-11',
        'categoryId': 'cat-5',
        'name': 'Groom Imperial Bespoke Grooming Ritual',
        'duration': 90,
        'bufferTime': 15,
        'price': 5500,
        'isActive': True,
        'description': 'Tailored beard sculpting, luxury charcoal detox facial, stress-relief scalp massage and precision haircut.',
        'imageUrl': 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=800&q=80',
        'popular': False
    }
]

# Global in-memory cache for synced staff and state
SYNC_CACHE = {
    'staff': DEFAULT_PRESENT_STAFF,
    'staffSynced': True,
    'services': DEFAULT_SERVICES,
    'categories': DEFAULT_CATEGORIES,
    'appointments_meta': {},
    'invoices': [],
    'settings': None
}

# Ensure all responses including errors and preflights carry full CORS headers
@app.after_request
def add_cors_headers(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type,Authorization,X-Requested-With'
    response.headers['Access-Control-Allow-Methods'] = 'GET,PUT,POST,DELETE,OPTIONS'
    return response

# --- SYNC PUSH ENDPOINT (FOR ADMIN & ALL CLIENTS TO PUSH STATE) ---
@app.route('/api/sync/push', methods=['POST', 'OPTIONS'])
def sync_push():
    if request.method == 'OPTIONS':
        res = jsonify({'status': 'ok'})
        res.headers['Access-Control-Allow-Origin'] = '*'
        res.headers['Access-Control-Allow-Headers'] = 'Content-Type,Authorization,X-Requested-With'
        res.headers['Access-Control-Allow-Methods'] = 'GET,PUT,POST,DELETE,OPTIONS'
        return res, 200

    payload = request.json or {}
    conn, engine = get_db_connection()
    cursor = conn.cursor()

    try:
        if 'staff' in payload and isinstance(payload['staff'], list):
            SYNC_CACHE['staff'] = payload['staff']
            SYNC_CACHE['staffSynced'] = True

            # Also delete face_templates for any staff that was removed
            active_ids = {s.get('id') for s in payload['staff'] if s.get('id')}
            try:
                cursor.execute("SELECT staff_id FROM face_templates")
                existing_templates = cursor.fetchall()
                for (t_id,) in existing_templates:
                    if t_id not in active_ids:
                        cursor.execute("DELETE FROM face_templates WHERE staff_id = ?", (t_id,))
                conn.commit()
            except Exception:
                pass

        if 'services' in payload and isinstance(payload['services'], list):
            SYNC_CACHE['services'] = payload['services']

        if 'categories' in payload and isinstance(payload['categories'], list):
            SYNC_CACHE['categories'] = payload['categories']

        if 'invoices' in payload and isinstance(payload['invoices'], list):
            SYNC_CACHE['invoices'] = payload['invoices']
            cursor.execute("DELETE FROM invoices")
            for inv_item in payload['invoices']:
                if isinstance(inv_item, dict):
                    upsert_invoice_row(cursor, engine, inv_item)
            conn.commit()

        if 'settings' in payload and isinstance(payload['settings'], dict):
            existing_settings = SYNC_CACHE.get('settings') or {}
            SYNC_CACHE['settings'] = {**existing_settings, **payload['settings']}

        if 'customers' in payload and isinstance(payload['customers'], list):
            for c in payload['customers']:
                clean_phone = c.get('phone', '').replace(' ', '')
                if clean_phone:
                    if engine == 'mysql':
                        cursor.execute("""
                            INSERT INTO customers (id, name, phone, tier, total_spent, visits_count, notes, created_at, last_visit)
                            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                            ON DUPLICATE KEY UPDATE name=VALUES(name), tier=VALUES(tier), total_spent=VALUES(total_spent), visits_count=VALUES(visits_count)
                        """, (c.get('id'), c.get('name'), clean_phone, c.get('tier', 'Member'), c.get('totalSpent', 0), c.get('visitsCount', 1), c.get('notes', ''), c.get('createdAt', ''), c.get('lastVisit', '')))
                    else:
                        cursor.execute("""
                            INSERT OR REPLACE INTO customers (id, name, phone, tier, total_spent, visits_count, notes, created_at, last_visit)
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """, (c.get('id'), c.get('name'), clean_phone, c.get('tier', 'Member'), c.get('totalSpent', 0), c.get('visitsCount', 1), c.get('notes', ''), c.get('createdAt', ''), c.get('lastVisit', '')))
            conn.commit()
    except Exception as err:
        pass
    finally:
        cursor.close()
        conn.close()

    return jsonify({'success': True, 'staffCount': len(SYNC_CACHE['staff'])}), 200

# --- GET ALL SYNC STATE (FOR ADMIN PORTAL TO AUTO-REFRESH) ---
@app.route('/api/sync/state', methods=['GET'])
def get_sync_state():
    conn, engine = get_db_connection()
    cursor = conn.cursor()

    customers = []
    appointments = []

    try:
        cust_order = "ORDER BY COALESCE(last_visit, created_at) DESC, created_at DESC"
        if engine == 'sqlite':
            cust_order = "ORDER BY COALESCE(last_visit, created_at) DESC, rowid DESC"
        cursor.execute(f"SELECT id, name, phone, tier, total_spent, visits_count, notes, created_at, last_visit FROM customers {cust_order}")
        cust_rows = cursor.fetchall()
        for r in cust_rows:
            customers.append({
                'id': r[0],
                'name': r[1],
                'phone': r[2],
                'tier': r[3],
                'totalSpent': float(r[4] or 0),
                'visitsCount': int(r[5] or 1),
                'notes': r[6],
                'createdAt': r[7],
                'lastVisit': r[8]
            })

        cursor.execute("SELECT id, booking_ref, customer_id, customer_name, customer_phone, customer_email, service_name, service_price, service_duration, staff_id, staff_name, date, start_time, end_time, status, payment_status, notes, source, created_at FROM appointments ORDER BY created_at DESC")
        apt_rows = cursor.fetchall()
        apt_meta_map = SYNC_CACHE.get('appointments_meta', {})
        for r in apt_rows:
            meta = apt_meta_map.get(r[0], {})
            apt_entry = {
                'id': r[0],
                'bookingRef': r[1],
                'customerId': r[2],
                'customerName': r[3],
                'customerPhone': r[4],
                'customerEmail': r[5],
                'serviceName': r[6],
                'servicePrice': float(r[7] or 0),
                'serviceDuration': int(r[8] or 0),
                'staffId': r[9],
                'staffName': r[10],
                'date': r[11],
                'startTime': r[12],
                'endTime': r[13],
                'status': r[14],
                'paymentStatus': r[15],
                'notes': r[16],
                'source': r[17],
                'createdAt': r[18]
            }
            if meta.get('serviceId'):
                apt_entry['serviceId'] = meta['serviceId']
            if meta.get('services'):
                apt_entry['services'] = meta['services']
            if meta.get('invoiceId'):
                apt_entry['invoiceId'] = meta['invoiceId']
            appointments.append(apt_entry)

        db_invoices = []
        inv_order = "ORDER BY created_at DESC"
        if engine == 'sqlite':
            inv_order = "ORDER BY rowid DESC"
        cursor.execute(f"SELECT data_json FROM invoices {inv_order}")
        seen_inv_ids = set()
        for (data_json,) in cursor.fetchall():
            try:
                inv_obj = json.loads(data_json)
                if inv_obj and inv_obj.get('id') and inv_obj['id'] not in seen_inv_ids:
                    db_invoices.append(inv_obj)
                    seen_inv_ids.add(inv_obj['id'])
            except Exception:
                pass
        for cached_inv in (SYNC_CACHE.get('invoices') or []):
            if cached_inv and cached_inv.get('id') and cached_inv['id'] not in seen_inv_ids:
                db_invoices.append(cached_inv)
                seen_inv_ids.add(cached_inv['id'])
    except Exception as err:
        print("get_sync_state error:", err)
        db_invoices = SYNC_CACHE.get('invoices') or []

    cursor.close()
    conn.close()
    return jsonify({
        'customers': customers,
        'appointments': appointments,
        'staff': SYNC_CACHE['staff'],
        'staffSynced': SYNC_CACHE['staffSynced'],
        'services': SYNC_CACHE['services'],
        'categories': SYNC_CACHE['categories'],
        'invoices': db_invoices,
        'settings': SYNC_CACHE.get('settings'),
        'lastUpdated': datetime.datetime.now().isoformat()
    })

# --- STAFF FACE ATTENDANCE & BIOMETRIC ENDPOINTS ---
@app.route('/api/attendance/state', methods=['GET'])
def get_attendance_state():
    conn, _ = get_db_connection()
    cursor = conn.cursor()
    face_templates = {}
    attendance_records = {}
    attendance_logs = []

    try:
        cursor.execute("SELECT staff_id, staff_name, embedding_json, embeddings_json, photo, angles_count, model_version, registration_status, registered_at FROM face_templates")
        for r in cursor.fetchall():
            face_templates[r[0]] = {
                'staffId': r[0],
                'staffName': r[1],
                'embedding': json.loads(r[2]) if r[2] else None,
                'embeddings': json.loads(r[3]) if r[3] else [],
                'photo': r[4],
                'anglesCount': int(r[5] or 1),
                'modelVersion': r[6],
                'registrationStatus': r[7] or 'ACTIVE',
                'registeredAt': r[8]
            }

        cursor.execute("SELECT attendance_id, staff_id, staff_name, date, shift_id, status, check_in, check_out, total_working_hours, face_verified, liveness_verified, similarity_score, face_recognition_result, latitude, longitude, accuracy, salon_distance, notes, updated_at FROM attendance_records")
        for r in cursor.fetchall():
            date_key = r[3]
            staff_key = r[1]
            if date_key not in attendance_records:
                attendance_records[date_key] = {}
            attendance_records[date_key][staff_key] = {
                'attendanceId': r[0],
                'staffId': staff_key,
                'employeeId': staff_key,
                'staffName': r[2],
                'employeeName': r[2],
                'date': date_key,
                'shiftId': r[4],
                'status': r[5],
                'checkIn': r[6] or '',
                'checkOut': r[7] or '',
                'totalWorkingHours': r[8] or '0.00',
                'faceVerified': bool(r[9]),
                'livenessVerified': bool(r[10]),
                'similarityScore': float(r[11] or 0),
                'faceRecognitionResult': r[12],
                'latitude': r[13],
                'longitude': r[14],
                'accuracy': r[15],
                'salonDistance': r[16],
                'notes': r[17] or '',
                'updatedAt': r[18]
            }

        cursor.execute("SELECT id, attendance_id, staff_id, staff_name, date, shift_id, action_type, time, status, face_recognition_result, salon_distance, latitude, longitude, similarity_score, timestamp FROM attendance_logs ORDER BY timestamp DESC LIMIT 200")
        for r in cursor.fetchall():
            attendance_logs.append({
                'id': r[0],
                'attendanceId': r[1],
                'staffId': r[2],
                'staffName': r[3],
                'date': r[4],
                'shiftId': r[5],
                'actionType': r[6],
                'time': r[7],
                'status': r[8],
                'faceRecognitionResult': r[9],
                'salonDistance': r[10],
                'latitude': r[11],
                'longitude': r[12],
                'similarityScore': r[13],
                'timestamp': r[14]
            })
    except Exception as err:
        print("get_sync_state error:", err)

    cursor.close()
    conn.close()
    return jsonify({
        'faceTemplates': face_templates,
        'attendanceRecords': attendance_records,
        'attendanceLogs': attendance_logs,
        'lastUpdated': datetime.datetime.now().isoformat()
    })


@app.route('/api/attendance/register-face', methods=['POST'])
def register_staff_face():
    data = request.json or {}
    staff_id = data.get('staffId')
    if not staff_id:
        return jsonify({'error': 'staffId is required'}), 400

    staff_name = data.get('staffName') or 'Staff Member'
    embeddings = data.get('embeddings') or ([data.get('embedding')] if data.get('embedding') else [])
    embedding = data.get('embedding') or (embeddings[0] if embeddings else None)
    angles = data.get('angles') or []
    photo = data.get('photo') or (angles[0] if angles else None)
    angles_count = len(angles) if angles else len(embeddings)
    model_version = 'AURA-Biometric-v3'
    registered_at = datetime.datetime.now().isoformat()

    conn, engine = get_db_connection()
    cursor = conn.cursor()
    try:
        emb_json = json.dumps(embedding)
        embs_json = json.dumps(embeddings)
        if engine == 'mysql':
            cursor.execute("""
                INSERT INTO face_templates (staff_id, staff_name, embedding_json, embeddings_json, photo, angles_count, model_version, registration_status, registered_at)
                VALUES (%s, %s, %s, %s, %s, %s, %s, 'ACTIVE', %s)
                ON DUPLICATE KEY UPDATE
                  staff_name=VALUES(staff_name),
                  embedding_json=VALUES(embedding_json),
                  embeddings_json=VALUES(embeddings_json),
                  photo=VALUES(photo),
                  angles_count=VALUES(angles_count),
                  model_version=VALUES(model_version),
                  registered_at=VALUES(registered_at)
            """, (staff_id, staff_name, emb_json, embs_json, photo, angles_count, model_version, registered_at))
        else:
            cursor.execute("""
                INSERT OR REPLACE INTO face_templates (staff_id, staff_name, embedding_json, embeddings_json, photo, angles_count, model_version, registration_status, registered_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?)
            """, (staff_id, staff_name, emb_json, embs_json, photo, angles_count, model_version, registered_at))
        conn.commit()
    except Exception as err:
        conn.rollback()
        cursor.close()
        conn.close()
        return jsonify({'error': str(err)}), 500

    cursor.close()
    conn.close()
    return jsonify({
        'success': True,
        'message': f'Face Registration Successful for {staff_name}',
        'template': {
            'staffId': staff_id,
            'staffName': staff_name,
            'embedding': embedding,
            'embeddings': embeddings,
            'photo': photo,
            'anglesCount': angles_count,
            'registrationStatus': 'ACTIVE',
            'registeredAt': registered_at
        }
    })


@app.route('/api/attendance/mark', methods=['POST'])
def mark_staff_attendance():
    data = request.json or {}
    staff_id = data.get('staffId') or data.get('employeeId')
    if not staff_id:
        return jsonify({'error': 'Employee / Staff ID is required'}), 400

    staff_name = data.get('staffName') or data.get('employeeName') or 'Staff Member'
    action_type = data.get('actionType', 'check-in')
    today_str = data.get('date') or datetime.date.today().isoformat()
    now_dt = datetime.datetime.now()
    current_time = data.get('time') or now_dt.strftime('%H:%M')
    shift_id = data.get('shiftId') or 'SHIFT-1'
    coords = data.get('coordinates') or {}
    salon_distance = data.get('salonDistance', 12)
    face_verified = 1 if data.get('faceVerified', True) else 0
    liveness_verified = 1 if data.get('livenessVerified', True) else 0
    similarity_score = float(data.get('similarityScore', 0.94))
    face_result = data.get('faceRecognitionResult') or ('VERIFIED' if face_verified else 'MANUAL_PIN')
    notes = data.get('notes', '')

    conn, engine = get_db_connection()
    cursor = conn.cursor()
    ph = '%s' if engine == 'mysql' else '?'

    try:
        cursor.execute(
            f"SELECT attendance_id, status, check_in, check_out, total_working_hours, staff_name, shift_id FROM attendance_records WHERE staff_id = {ph} AND date = {ph}",
            (staff_id, today_str)
        )
        existing = cursor.fetchone()
        ex_att_id = existing[0] if existing else None
        ex_status = existing[1] if existing else None
        ex_check_in = existing[2] if existing else ''
        ex_check_out = existing[3] if existing else ''
        ex_hours = existing[4] if existing else '0.00'

        if action_type == 'check-in' and ex_check_in:
            cursor.close()
            conn.close()
            return jsonify({'success': False, 'error': f'Duplicate Check-In prevented. Already checked in today at {ex_check_in}.'}), 409

        if action_type == 'check-out':
            if not ex_check_in:
                cursor.close()
                conn.close()
                return jsonify({'success': False, 'error': 'Check-Out cannot happen before Check-In. Please check in first.'}), 400
            if ex_check_out:
                cursor.close()
                conn.close()
                return jsonify({'success': False, 'error': f'Already checked out today at {ex_check_out}. Duplicate check-out prevented.'}), 409

        total_working_hours = ex_hours or '0.00'
        new_status = data.get('status') or ex_status or 'Present'
        check_in_val = current_time if action_type == 'check-in' else ex_check_in
        check_out_val = current_time if action_type == 'check-out' else ex_check_out

        if action_type == 'check-out':
            try:
                in_h, in_m = [int(x) for x in (ex_check_in or current_time).split(':')]
                out_h, out_m = [int(x) for x in current_time.split(':')]
                diff_mins = max(0, (out_h * 60 + out_m) - (in_h * 60 + in_m))
                if data.get('autoDeductBreakOnCheckOut') and int(data.get('breakDurationMinutes', 0)) > 0:
                    brk = int(data.get('breakDurationMinutes', 0))
                    if diff_mins > brk:
                        diff_mins -= brk
                total_working_hours = f"{diff_mins / 60.0:.2f}"
            except Exception:
                pass
            new_status = data.get('status') or 'Checked Out'

        att_id = ex_att_id or data.get('attendanceId') or f"ATT-{today_str.replace('-', '')}-{staff_id}-{int(now_dt.timestamp()*1000) % 10000}"
        updated_at = now_dt.isoformat()

        if existing:
            cursor.execute(f"""
                UPDATE attendance_records
                SET staff_name={ph}, shift_id={ph}, status={ph}, check_in={ph}, check_out={ph},
                    total_working_hours={ph}, face_verified={ph}, liveness_verified={ph},
                    similarity_score={ph}, face_recognition_result={ph}, latitude={ph}, longitude={ph},
                    accuracy={ph}, salon_distance={ph}, notes={ph}, updated_at={ph}
                WHERE attendance_id={ph}
            """, (staff_name, shift_id, new_status, check_in_val, check_out_val, total_working_hours,
                  face_verified, liveness_verified, similarity_score, face_result,
                  coords.get('latitude'), coords.get('longitude'), coords.get('accuracy', 15),
                  salon_distance, notes, updated_at, att_id))
        else:
            cursor.execute(f"""
                INSERT INTO attendance_records
                (attendance_id, staff_id, staff_name, date, shift_id, status, check_in, check_out, total_working_hours, face_verified, liveness_verified, similarity_score, face_recognition_result, latitude, longitude, accuracy, salon_distance, notes, updated_at)
                VALUES ({ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph})
            """, (att_id, staff_id, staff_name, today_str, shift_id, new_status, check_in_val, check_out_val,
                  total_working_hours, face_verified, liveness_verified, similarity_score, face_result,
                  coords.get('latitude'), coords.get('longitude'), coords.get('accuracy', 15),
                  salon_distance, notes, updated_at))

        log_id = f"att-log-{int(now_dt.timestamp()*1000)}"
        cursor.execute(f"""
            INSERT INTO attendance_logs
            (id, attendance_id, staff_id, staff_name, date, shift_id, action_type, time, status, face_recognition_result, salon_distance, latitude, longitude, similarity_score, timestamp)
            VALUES ({ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph})
        """, (log_id, att_id, staff_id, staff_name, today_str, shift_id, action_type, current_time,
              new_status, face_result, salon_distance, coords.get('latitude'), coords.get('longitude'),
              similarity_score, updated_at))

        conn.commit()
    except Exception as err:
        conn.rollback()
        cursor.close()
        conn.close()
        return jsonify({'error': str(err)}), 500

    cursor.close()
    conn.close()
    return jsonify({
        'success': True,
        'message': f'Face Check-In Successful! Welcome, {staff_name}.' if action_type == 'check-in' else f'Face Check-Out Successful! Have a nice day, {staff_name}.',
        'record': {
            'attendanceId': att_id,
            'staffId': staff_id,
            'employeeId': staff_id,
            'staffName': staff_name,
            'employeeName': staff_name,
            'date': today_str,
            'shiftId': shift_id,
            'status': new_status,
            'checkIn': check_in_val,
            'checkOut': check_out_val,
            'totalWorkingHours': total_working_hours,
            'faceRecognitionResult': face_result
        }
    })


FRONTEND_DIST = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'frontend', 'dist'))

@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_frontend(path):
    if path.startswith('api/'):
        return jsonify({'error': 'API endpoint not found'}), 404
    if os.path.isdir(FRONTEND_DIST):
        target = os.path.join(FRONTEND_DIST, path)
        if path and os.path.isfile(target):
            return send_from_directory(FRONTEND_DIST, path)
        index_file = os.path.join(FRONTEND_DIST, 'index.html')
        if os.path.isfile(index_file):
            return send_from_directory(FRONTEND_DIST, 'index.html')
    return jsonify({
        'status': 'online',
        'service': 'AURA Salon Backend API',
        'health': '/api/health'
    })

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    print(f"=================================================")
    print(f"  AURA Salon Python & MySQL Backend Online!")
    print(f"  Running on: http://0.0.0.0:{port}")
    print(f"=================================================")
    app.run(host='0.0.0.0', port=port, debug=False)
