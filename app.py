import os
import json
import sqlite3
import hashlib
from flask import Flask, jsonify, request, send_from_directory

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
DIST_DIR = os.path.join(BASE_DIR, 'frontend', 'dist')

app = Flask(__name__, static_folder=DIST_DIR, static_url_path='/')

DB_FILE = 'games.db'
DATA_FILE = 'game_data.js'
DEFAULT_PASS_HASH = '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4' # SHA-256 for "1234"

def normalize_year(value):
    try:
        if value is None:
            return 0
        return int(float(value))
    except Exception:
        return 0

def load_json_value(value):
    try:
        return json.loads(value)
    except Exception:
        return value

def get_db_connection():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Create games table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS games (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            original_id TEXT,
            zh_name TEXT NOT NULL,
            en_name TEXT,
            score INTEGER,
            age_limit INTEGER,
            year INTEGER,
            desc TEXT,
            platforms TEXT, -- JSON array
            tags TEXT       -- JSON array
        )
    ''')

    # Add pending_delete column if missing
    try:
        cursor.execute("ALTER TABLE games ADD COLUMN pending_delete INTEGER DEFAULT 0")
    except sqlite3.OperationalError:
        pass

    # Notes table for per-game memos
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS game_notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            game_id INTEGER NOT NULL,
            memo TEXT,
            played INTEGER DEFAULT 0,
            fun INTEGER DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_game_notes_game_id ON game_notes (game_id)')

    # Correction history table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS game_corrections (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            game_id INTEGER NOT NULL,
            field TEXT,
            old_value TEXT,
            new_value TEXT,
            action TEXT DEFAULT 'update', -- update | duplicate
            status TEXT DEFAULT 'applied',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_game_corrections_game_id ON game_corrections (game_id)')

    # Normalize year column to integers
    try:
        cursor.execute("UPDATE games SET year = CAST(year AS INTEGER) WHERE year IS NOT NULL")
        conn.commit()
    except Exception:
        pass
    
    # Create settings table for password
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT
        )
    ''')
    
    # Check if password exists, if not set default
    cursor.execute('SELECT value FROM settings WHERE key = ?', ('parent_password',))
    if not cursor.fetchone():
        cursor.execute('INSERT INTO settings (key, value) VALUES (?, ?)', ('parent_password', DEFAULT_PASS_HASH))
    
    # Check if games exist
    cursor.execute('SELECT count(*) FROM games')
    count = cursor.fetchone()[0]
    
    if count == 0 and os.path.exists(DATA_FILE):
        print("Importing data from game_data.js...")
        try:
            with open(DATA_FILE, 'r', encoding='utf-8') as f:
                content = f.read()
                # Strip JS assignment to get JSON
                json_str = content.replace('window.GAME_LIBRARY_DATA =', '').strip().rstrip(';')
                data = json.loads(json_str)
                
                # Deduplication logic
                seen_games = {} # zh_name -> game_data
                
                for game in data:
                    name = game.get('zhName') or game.get('name') or 'Unknown'
                    # Normalize tags
                    tags = game.get('tags', [])
                    if isinstance(tags, list):
                        tags = [t.strip() for t in tags if isinstance(t, str) and t.strip() and t not in ['是', '否', '---']]
                    else:
                        tags = []
                        
                    # Normalize platforms
                    platforms = game.get('platforms', [])
                    if not isinstance(platforms, list):
                        platforms = []
                        
                    # Parse age
                    age_str = str(game.get('age', '0'))
                    age_limit = 0
                    try:
                        import re
                        match = re.search(r'\d+', age_str)
                        if match:
                            age_limit = int(match.group())
                    except:
                        pass

                    if name in seen_games:
                        # Merge logic
                        existing = seen_games[name]
                        # Merge platforms
                        existing['platforms'] = list(set(existing['platforms'] + platforms))
                        # Merge tags
                        existing['tags'] = list(set(existing['tags'] + tags))
                        # Keep higher score
                        try:
                            new_score = int(game.get('score', 0))
                        except:
                            new_score = 0
                            
                        try:
                            old_score = int(existing.get('score', 0))
                        except:
                            old_score = 0
                            
                        if new_score > old_score:
                            existing['score'] = new_score
                    else:
                        try:
                            score = int(game.get('score', 0))
                        except:
                            score = 0
                            
                        seen_games[name] = {
                            'original_id': game.get('id'),
                            'zh_name': name,
                            'en_name': game.get('enName', ''),
                            'score': score,
                            'age_limit': age_limit,
                            'year': normalize_year(game.get('year', 0)),
                            'desc': game.get('desc', ''),
                            'platforms': platforms,
                            'tags': tags
                        }
                
                # Insert into DB
                for game in seen_games.values():
                    cursor.execute('''
                        INSERT INTO games (original_id, zh_name, en_name, score, age_limit, year, desc, platforms, tags)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ''', (
                        game['original_id'],
                        game['zh_name'],
                        game['en_name'],
                        game['score'],
                        game['age_limit'],
                        normalize_year(game['year']),
                        game['desc'],
                        json.dumps(game['platforms'], ensure_ascii=False),
                        json.dumps(game['tags'], ensure_ascii=False)
                    ))
                
                print(f"Imported {len(seen_games)} unique games.")
                conn.commit()
        except Exception as e:
            print(f"Error importing data: {e}")
            
    conn.close()

# Initialize DB on startup
init_db()

@app.route('/')
def index():
    return send_from_directory(app.static_folder, 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    full_path = os.path.join(app.static_folder, path)
    if path and os.path.isfile(full_path):
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.static_folder, 'index.html')

@app.route('/api/games')
def get_games():
    conn = get_db_connection()
    games = conn.execute('SELECT * FROM games ORDER BY id DESC').fetchall()
    notes = conn.execute('SELECT id, game_id, memo, played, fun, created_at FROM game_notes ORDER BY created_at DESC').fetchall()
    conn.close()

    note_map = {}
    for note in notes:
        game_id = note['game_id']
        note_entry = {
            'id': note['id'],
            'gameId': note['game_id'],
            'memo': note['memo'] or '',
            'played': bool(note['played']),
            'fun': bool(note['fun']),
            'createdAt': note['created_at'],
        }
        note_map.setdefault(game_id, []).append(note_entry)

    result = []
    for game in games:
        result.append({
            'id': game['id'],
            'zhName': game['zh_name'],
            'enName': game['en_name'],
            'score': game['score'],
            'ageLimit': game['age_limit'],
            'year': normalize_year(game['year']),
            'desc': game['desc'],
            'platforms': json.loads(game['platforms']),
            'tags': json.loads(game['tags']),
            'notes': note_map.get(game['id'], []),
            'pendingDelete': bool(game['pending_delete']) if 'pending_delete' in game.keys() else False
        })
    return jsonify(result)

@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    password_hash = data.get('hash')
    
    conn = get_db_connection()
    stored_hash = conn.execute('SELECT value FROM settings WHERE key = ?', ('parent_password',)).fetchone()['value']
    conn.close()
    
    if password_hash == stored_hash:
        return jsonify({'success': True})
    return jsonify({'success': False}), 401

@app.route('/api/password', methods=['PUT'])
def change_password():
    data = request.json
    old_hash = data.get('oldHash')
    new_hash = data.get('newHash')
    
    conn = get_db_connection()
    stored_hash = conn.execute('SELECT value FROM settings WHERE key = ?', ('parent_password',)).fetchone()['value']
    
    if old_hash != stored_hash:
        conn.close()
        return jsonify({'success': False, 'message': '旧密码错误'}), 401
        
    conn.execute('UPDATE settings SET value = ? WHERE key = ?', (new_hash, 'parent_password'))
    conn.commit()
    conn.close()
    
    return jsonify({'success': True})

@app.route('/api/games/<int:game_id>/notes', methods=['POST'])
def add_note(game_id):
    data = request.json or {}
    memo = (data.get('memo') or '').strip()
    played = 1 if data.get('played') else 0
    fun = 1 if data.get('fun') else 0

    conn = get_db_connection()
    # Ensure game exists
    game_exists = conn.execute('SELECT id FROM games WHERE id = ?', (game_id,)).fetchone()
    if not game_exists:
        conn.close()
        return jsonify({'success': False, 'message': '游戏不存在'}), 404

    cursor = conn.cursor()
    cursor.execute(
        'INSERT INTO game_notes (game_id, memo, played, fun) VALUES (?, ?, ?, ?)',
        (game_id, memo, played, fun)
    )
    conn.commit()
    note_id = cursor.lastrowid
    row = cursor.execute(
        'SELECT id, game_id, memo, played, fun, created_at FROM game_notes WHERE id = ?',
        (note_id,)
    ).fetchone()
    conn.close()

    note_entry = {
        'id': row['id'],
        'gameId': row['game_id'],
        'memo': row['memo'] or '',
        'played': bool(row['played']),
        'fun': bool(row['fun']),
        'createdAt': row['created_at'],
    }
    return jsonify({'success': True, 'note': note_entry})

@app.route('/api/games/<int:game_id>/notes/<int:note_id>', methods=['PUT'])
def update_note(game_id, note_id):
    data = request.json or {}
    memo = (data.get('memo') or '').strip()
    played = 1 if data.get('played') else 0
    fun = 1 if data.get('fun') else 0

    conn = get_db_connection()
    note_row = conn.execute(
        'SELECT id, game_id FROM game_notes WHERE id = ?',
        (note_id,)
    ).fetchone()
    if not note_row or note_row['game_id'] != game_id:
        conn.close()
        return jsonify({'success': False, 'message': '笔记不存在'}), 404

    conn.execute(
        'UPDATE game_notes SET memo = ?, played = ?, fun = ? WHERE id = ?',
        (memo, played, fun, note_id)
    )
    conn.commit()
    row = conn.execute(
        'SELECT id, game_id, memo, played, fun, created_at FROM game_notes WHERE id = ?',
        (note_id,)
    ).fetchone()
    conn.close()

    note_entry = {
        'id': row['id'],
        'gameId': row['game_id'],
        'memo': row['memo'] or '',
        'played': bool(row['played']),
        'fun': bool(row['fun']),
        'createdAt': row['created_at'],
    }
    return jsonify({'success': True, 'note': note_entry})

def serialize_value(value):
    if isinstance(value, str):
        parts = [v.strip() for v in value.split(',') if v.strip()]
        return json.dumps(parts, ensure_ascii=False)
    if isinstance(value, list):
        return json.dumps(value, ensure_ascii=False)
    return json.dumps([], ensure_ascii=False)

@app.route('/api/games/<int:game_id>/correct', methods=['POST'])
def correct_game(game_id):
    data = request.json or {}
    field = data.get('field')
    new_value = data.get('value')

    allowed_map = {
        'zhName': 'zh_name',
        'enName': 'en_name',
        'score': 'score',
        'ageLimit': 'age_limit',
        'year': 'year',
        'desc': 'desc',
        'platforms': 'platforms',
        'tags': 'tags',
    }

    if field not in allowed_map:
        return jsonify({'success': False, 'message': '不支持的字段'}), 400

    conn = get_db_connection()
    row = conn.execute('SELECT * FROM games WHERE id = ?', (game_id,)).fetchone()
    if not row:
        conn.close()
        return jsonify({'success': False, 'message': '游戏不存在'}), 404

    column = allowed_map[field]
    old_value = row[column]

    # Normalize value types
    if column in ['score', 'age_limit']:
        try:
            new_value_clean = int(new_value)
        except Exception:
            new_value_clean = 0
    elif column == 'year':
        new_value_clean = normalize_year(new_value)
    elif column == 'platforms':
        new_value_clean = serialize_value(new_value)
    elif column == 'tags':
        new_value_clean = serialize_value(new_value)
    else:
        new_value_clean = new_value

    conn.execute(f'UPDATE games SET {column} = ? WHERE id = ?', (new_value_clean, game_id))
    conn.execute(
        'INSERT INTO game_corrections (game_id, field, old_value, new_value, action) VALUES (?, ?, ?, ?, ?)',
        (game_id, field, json.dumps(old_value, ensure_ascii=False), json.dumps(new_value, ensure_ascii=False), 'update')
    )
    conn.commit()

    updated_row = conn.execute('SELECT * FROM games WHERE id = ?', (game_id,)).fetchone()
    conn.close()

    updated_game = {
        'id': updated_row['id'],
        'zhName': updated_row['zh_name'],
        'enName': updated_row['en_name'],
        'score': updated_row['score'],
        'ageLimit': updated_row['age_limit'],
        'year': normalize_year(updated_row['year']),
        'desc': updated_row['desc'],
        'platforms': json.loads(updated_row['platforms']),
        'tags': json.loads(updated_row['tags']),
        'notes': [],
        'pendingDelete': bool(updated_row['pending_delete']) if 'pending_delete' in updated_row.keys() else False
    }
    return jsonify({'success': True, 'game': updated_game})

@app.route('/api/games/<int:game_id>/flag_duplicate', methods=['POST'])
def flag_duplicate(game_id):
    conn = get_db_connection()
    row = conn.execute('SELECT * FROM games WHERE id = ?', (game_id,)).fetchone()
    if not row:
        conn.close()
        return jsonify({'success': False, 'message': '游戏不存在'}), 404

    conn.execute('UPDATE games SET pending_delete = 1 WHERE id = ?', (game_id,))
    conn.execute(
        'INSERT INTO game_corrections (game_id, field, old_value, new_value, action) VALUES (?, ?, ?, ?, ?)',
        (game_id, 'pendingDelete', '0', '1', 'duplicate')
    )
    conn.commit()
    conn.close()
    return jsonify({'success': True})

if __name__ == '__main__':
    print("Starting Game Database Server on http://localhost:8000")
    app.run(host='0.0.0.0', port=8000, debug=True)
