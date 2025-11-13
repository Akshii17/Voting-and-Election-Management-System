from flask import Flask, render_template, request, redirect, url_for, jsonify
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import UniqueConstraint
from werkzeug.security import generate_password_hash, check_password_hash
import os
from sqlalchemy import inspect, text

app = Flask(__name__)

# ==============================================================
# DATABASE CONFIGURATION
# ==============================================================

# Define database file path
basedir = os.path.abspath(os.path.dirname(__file__))
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(basedir, 'votesecure.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Initialize SQLAlchemy
db = SQLAlchemy(app)

# ==============================================================
# MODELS
# ==============================================================

class Voter(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    voter_identifier = db.Column(db.String(50), unique=True, nullable=False)  # public voter ID
    password_hash = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(20), default='pending', nullable=False)  # pending | approved
    polling_booth = db.Column(db.String(200), nullable=True)

    votes = db.relationship('Vote', backref='voter', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'voter_identifier': self.voter_identifier,
            'status': self.status
        }


class Election(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(150), nullable=False)
    date = db.Column(db.String(20), nullable=False)  # ISO date string for simplicity
    status = db.Column(db.String(20), default='upcoming', nullable=False)  # upcoming | ongoing | completed

    candidates = db.relationship('Candidate', backref='election', lazy=True)
    votes = db.relationship('Vote', backref='election', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'date': self.date,
            'status': self.status
        }


class Candidate(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    party = db.Column(db.String(100), nullable=False)
    symbol = db.Column(db.String(100), nullable=True)
    election_id = db.Column(db.Integer, db.ForeignKey('election.id'), nullable=False)
    status = db.Column(db.String(20), default='pending', nullable=False)  # pending | approved

    votes = db.relationship('Vote', backref='candidate', lazy=True)

    __table_args__ = (
        UniqueConstraint('name', 'party', 'election_id', name='uq_candidate_unique_per_election'),
    )

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'party': self.party,
            'symbol': self.symbol,
            'election_id': self.election_id
        }


class Vote(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    voter_id = db.Column(db.Integer, db.ForeignKey('voter.id'), nullable=False)
    election_id = db.Column(db.Integer, db.ForeignKey('election.id'), nullable=False)
    candidate_id = db.Column(db.Integer, db.ForeignKey('candidate.id'), nullable=False)

    __table_args__ = (
        UniqueConstraint('voter_id', 'election_id', name='uq_one_vote_per_election'),
    )


class Result(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    election_id = db.Column(db.Integer, db.ForeignKey('election.id'), nullable=False)
    candidate_id = db.Column(db.Integer, db.ForeignKey('candidate.id'), nullable=False, unique=True)
    votes = db.Column(db.Integer, default=0, nullable=False)

# Create database (create tables if not exist)
with app.app_context():
    db.create_all()

    # Ensure candidate table has status column (older databases may lack it)
    inspector = inspect(db.engine)
    candidate_columns = {col['name'] for col in inspector.get_columns('candidate')}
    if 'status' not in candidate_columns:
        db.session.execute(text("ALTER TABLE candidate ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'pending'"))
        db.session.commit()

    # Ensure voter table has required columns (legacy DB compatibility)
    voter_columns = {col['name'] for col in inspector.get_columns('voter')}
    # voter_identifier column
    if 'voter_identifier' not in voter_columns:
        db.session.execute(text("ALTER TABLE voter ADD COLUMN voter_identifier VARCHAR(50)"))
        # Create unique index to emulate model's unique constraint
        db.session.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS uq_voter_identifier ON voter(voter_identifier)"))
        db.session.commit()
    # password_hash column
    if 'password_hash' not in voter_columns:
        db.session.execute(text("ALTER TABLE voter ADD COLUMN password_hash VARCHAR(255)"))
        db.session.commit()
    # status column
    if 'status' not in voter_columns:
        db.session.execute(text("ALTER TABLE voter ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'pending'"))
        db.session.commit()
    # polling_booth column
    if 'polling_booth' not in voter_columns:
        db.session.execute(text("ALTER TABLE voter ADD COLUMN polling_booth VARCHAR(200)"))
        db.session.commit()

# ==============================================================
# ROUTES
# ==============================================================

# ----------- Main / Login Page -----------
@app.route('/')
def index():
    return render_template('index.html')


# ----------- Voter Routes -----------
@app.route('/homepage')
def homepage():
    return render_template('homepage.html')

@app.route('/voter')
def voter():
    return render_template('voter.html')

@app.route('/elections')
def elections():
    return render_template('elections.html')

@app.route('/candidate')
def candidate():
    return render_template('candidate.html')

@app.route('/candidates')
def candidates():
    return render_template('candidates.html')

@app.route('/results')
def results():
    return render_template('results.html')


# ----------- API: Voters -----------
@app.route('/api/voters/register', methods=['POST'])
def api_register_voter():
    try:
        data = request.get_json(silent=True) or request.form
        name = data.get('name')
        voter_identifier = data.get('voter_identifier')
        password = data.get('password')

        if not name or not voter_identifier or not password:
            return jsonify({'error': 'name, voter_identifier, and password are required'}), 400

        # Convert to strings and strip whitespace
        name = str(name).strip() if name else ''
        voter_identifier = str(voter_identifier).strip() if voter_identifier else ''
        password = str(password) if password else ''

        # Validate that name is not empty after stripping
        if not name:
            return jsonify({'error': 'name cannot be empty'}), 400

        # Validate that voter_identifier is not empty after stripping
        if not voter_identifier:
            return jsonify({'error': 'voter_identifier cannot be empty'}), 400

        # Validate that password is not empty
        if not password:
            return jsonify({'error': 'password cannot be empty'}), 400

        # Check if voter_identifier already exists
        existing_voter = Voter.query.filter_by(voter_identifier=voter_identifier).first()
        if existing_voter:
            return jsonify({'error': f'Voter with ID {voter_identifier} already exists'}), 409

        # Create new voter
        voter = Voter(
            name=name,
            voter_identifier=voter_identifier,
            password_hash=generate_password_hash(password),
            status='pending'
        )
        db.session.add(voter)
        db.session.commit()
        return jsonify({'message': 'registered', 'voter': voter.to_dict()}), 201
    except Exception as e:
        db.session.rollback()
        error_message = str(e)
        # Log the error for debugging
        app.logger.error(f'Error registering voter: {error_message}')
        return jsonify({'error': f'Registration failed: {error_message}'}), 500


@app.route('/api/voters/pending', methods=['GET'])
def api_pending_voters():
    voters = Voter.query.filter_by(status='pending').all()
    return jsonify([v.to_dict() for v in voters])


@app.route('/api/voters/approve/<int:voter_id>', methods=['POST'])
def api_approve_voter(voter_id):
    voter = Voter.query.get_or_404(voter_id)
    voter.status = 'approved'
    db.session.commit()
    return jsonify({'message': 'approved', 'voter': voter.to_dict()})


@app.route('/api/voters/approved', methods=['GET'])
def api_approved_voters():
    voters = Voter.query.filter_by(status='approved').all()
    return jsonify([v.to_dict() for v in voters])


@app.route('/api/voters/assign-booth', methods=['POST'])
def api_assign_booth():
    data = request.get_json(silent=True) or request.form
    voter_identifier = data.get('voter_identifier')
    polling_booth = data.get('polling_booth')
    if not voter_identifier or not polling_booth:
        return jsonify({'error': 'voter_identifier and polling_booth are required'}), 400
    voter = Voter.query.filter_by(voter_identifier=voter_identifier).first()
    if not voter:
        return jsonify({'error': 'voter not found'}), 404
    if voter.status != 'approved':
        return jsonify({'error': 'voter not approved'}), 400
    voter.polling_booth = polling_booth
    db.session.commit()
    return jsonify({'message': 'assigned', 'voter': voter.to_dict(), 'polling_booth': voter.polling_booth})


@app.route('/api/voters/<voter_identifier>/booth', methods=['GET'])
def api_get_booth(voter_identifier):
    voter = Voter.query.filter_by(voter_identifier=voter_identifier).first()
    if not voter:
        return jsonify({'error': 'voter not found'}), 404
    return jsonify({'voter_identifier': voter.voter_identifier, 'name': voter.name, 'polling_booth': voter.polling_booth})


@app.route('/api/voters/login', methods=['POST'])
def api_voter_login():
    data = request.get_json(silent=True) or request.form
    voter_identifier = data.get('voter_identifier')
    password = data.get('password')
    voter = Voter.query.filter_by(voter_identifier=voter_identifier).first()
    if not voter or not check_password_hash(voter.password_hash, password):
        return jsonify({'error': 'invalid credentials'}), 401
    if voter.status != 'approved':
        return jsonify({'error': 'voter not approved'}), 403
    return jsonify({'message': 'ok', 'voter': voter.to_dict()})


# ----------- API: Elections -----------
@app.route('/api/elections', methods=['GET', 'POST'])
def api_elections():
    if request.method == 'GET':
        elections = Election.query.order_by(Election.date.desc()).all()
        return jsonify([e.to_dict() for e in elections])

    data = request.get_json(silent=True) or request.form
    title = data.get('title')
    date_str = data.get('date')
    
    if not title or not date_str:
        return jsonify({'error': 'title and date are required'}), 400
    
    # Determine status from date: future/today = upcoming, past = completed
    try:
        from datetime import datetime, date as _date
        election_date = datetime.strptime(date_str, '%Y-%m-%d').date()
        today = _date.today()
        status = 'upcoming' if election_date >= today else 'completed'
    except Exception:
        status = 'upcoming'
    
    election = Election(title=title, date=date_str, status=status)
    db.session.add(election)
    db.session.commit()
    return jsonify({'message': 'created', 'election': election.to_dict()}), 201


@app.route('/api/elections/<int:election_id>', methods=['GET', 'PUT', 'DELETE'])
def api_election_detail(election_id):
    election = Election.query.get_or_404(election_id)
    if request.method == 'GET':
        return jsonify(election.to_dict())

    if request.method == 'DELETE':
        try:
            # Use raw SQL deletes in a safe order to avoid legacy schema issues
            db.session.execute(text("DELETE FROM vote WHERE election_id = :eid"), { 'eid': election_id })
            db.session.flush()
            db.session.execute(text("DELETE FROM result WHERE election_id = :eid"), { 'eid': election_id })
            db.session.flush()
            db.session.execute(text("DELETE FROM candidate WHERE election_id = :eid"), { 'eid': election_id })
            db.session.flush()
            db.session.execute(text("DELETE FROM election WHERE id = :eid"), { 'eid': election_id })
            db.session.commit()
            return jsonify({'message': 'deleted'})
        except Exception as e:
            db.session.rollback()
            app.logger.error(f'Error deleting election {election_id}: {e}')
            return jsonify({'error': 'failed to delete election'}), 500

    # PUT update
    data = request.get_json(silent=True) or request.form
    new_title = data.get('title', election.title)
    new_date = data.get('date', election.date)
    new_status = data.get('status')

    # If status not provided, recompute from date
    if not new_status:
        try:
            from datetime import datetime, date as _date
            d = datetime.strptime(new_date, '%Y-%m-%d').date()
            new_status = 'upcoming' if d >= _date.today() else 'completed'
        except Exception:
            new_status = election.status

    election.title = new_title
    election.date = new_date
    election.status = new_status
    db.session.commit()
    return jsonify({'message': 'updated', 'election': election.to_dict()})


# ----------- API: Candidates -----------
@app.route('/api/candidates', methods=['GET', 'POST'])
def api_candidates():
    if request.method == 'GET':
        election_id = request.args.get('election_id', type=int)
        status = request.args.get('status')
        query = Candidate.query
        if election_id:
            query = query.filter_by(election_id=election_id)
        if status:
            query = query.filter_by(status=status)
        candidates = query.all()
        return jsonify([c.to_dict() for c in candidates])

    data = request.get_json(silent=True) or request.form
    name = data.get('name')
    party = data.get('party')
    symbol = data.get('symbol')
    # Parse election_id safely (dict.get doesn't support 'type' kwarg)
    raw_election_id = data.get('election_id')
    try:
        election_id = int(raw_election_id) if raw_election_id is not None else None
    except (TypeError, ValueError):
        election_id = None
    if not all([name, party, election_id]):
        return jsonify({'error': 'name, party, election_id are required'}), 400
    # Ensure election exists
    Election.query.get_or_404(election_id)
    candidate = Candidate(name=name, party=party, symbol=symbol, election_id=election_id, status='pending')
    db.session.add(candidate)
    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'candidate already exists for this election'}), 409
    return jsonify({'message': 'created', 'candidate': candidate.to_dict()}), 201


@app.route('/api/candidates/<int:candidate_id>', methods=['PUT', 'DELETE'])
def api_candidate_detail(candidate_id):
    candidate = Candidate.query.get_or_404(candidate_id)
    if request.method == 'DELETE':
        try:
            # Defensive: ensure legacy DBs have candidate.status column (best-effort)
            try:
                inspector = inspect(db.engine)
                candidate_columns = {col['name'] for col in inspector.get_columns('candidate')}
                if 'status' not in candidate_columns:
                    db.session.execute(text("ALTER TABLE candidate ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'pending'"))
                    db.session.flush()
            except Exception:
                pass

            # Use raw SQL deletes to avoid ORM emitting SELECTs for legacy schemas
            db.session.execute(text("DELETE FROM vote WHERE election_id = :eid"), { 'eid': candidate.election_id })
            db.session.flush()
            db.session.execute(text("DELETE FROM result WHERE election_id = :eid"), { 'eid': candidate.election_id })
            db.session.flush()
            db.session.execute(text("DELETE FROM candidate WHERE election_id = :eid"), { 'eid': candidate.election_id })
            db.session.flush()
            db.session.execute(text("DELETE FROM election WHERE id = :eid"), { 'eid': candidate.election_id })
            db.session.commit()
            return jsonify({'message': 'deleted'})
        except Exception as e:
            db.session.rollback()
            error_msg = str(e)
            app.logger.error(f'Error deleting candidate {candidate_id}: {error_msg}')
            return jsonify({'error': f'failed to delete candidate: {error_msg}'}), 500

    data = request.get_json(silent=True) or request.form
    candidate.name = data.get('name', candidate.name)
    candidate.party = data.get('party', candidate.party)
    candidate.symbol = data.get('symbol', candidate.symbol)
    candidate.status = data.get('status', candidate.status)
    db.session.commit()
    return jsonify({'message': 'updated', 'candidate': candidate.to_dict()})


@app.route('/api/candidates/pending', methods=['GET'])
def api_pending_candidates():
    candidates = Candidate.query.filter_by(status='pending').all()
    return jsonify([c.to_dict() for c in candidates])


@app.route('/api/candidates/approve/<int:candidate_id>', methods=['POST'])
def api_approve_candidate(candidate_id):
    candidate = Candidate.query.get_or_404(candidate_id)
    candidate.status = 'approved'
    db.session.commit()
    return jsonify({'message': 'approved', 'candidate': candidate.to_dict()})


# ----------- API: Voting -----------
@app.route('/api/vote', methods=['POST'])
def api_vote():
    data = request.get_json(silent=True) or request.form
    voter_identifier = data.get('voter_identifier')
    election_id = data.get('election_id', type=int)
    candidate_id = data.get('candidate_id', type=int)

    if not all([voter_identifier, election_id, candidate_id]):
        return jsonify({'error': 'voter_identifier, election_id, candidate_id are required'}), 400

    voter = Voter.query.filter_by(voter_identifier=voter_identifier).first()
    if not voter:
        return jsonify({'error': 'voter not found'}), 404
    if voter.status != 'approved':
        return jsonify({'error': 'voter not approved'}), 403

    election = Election.query.get_or_404(election_id)
    if election.status not in ('ongoing', 'upcoming'):
        return jsonify({'error': 'voting closed for this election'}), 400

    candidate = Candidate.query.get_or_404(candidate_id)
    if candidate.election_id != election.id:
        return jsonify({'error': 'candidate does not belong to election'}), 400

    vote = Vote(voter_id=voter.id, election_id=election.id, candidate_id=candidate.id)
    db.session.add(vote)
    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        return jsonify({'error': 'voter has already voted in this election'}), 409

    return jsonify({'message': 'vote recorded'})


# ----------- API: Results -----------
@app.route('/api/results/<int:election_id>', methods=['GET'])
def api_results(election_id):
    Election.query.get_or_404(election_id)
    # Prefer manual results if present, else computed from votes
    manual = Result.query.join(Candidate, Candidate.id == Result.candidate_id).filter(Result.election_id == election_id).all()
    if manual:
        out = []
        for r in manual:
            cand = Candidate.query.get(r.candidate_id)
            out.append({'candidate_id': r.candidate_id, 'name': cand.name, 'party': cand.party, 'votes': r.votes})
        return jsonify(out)

    counts = (
        db.session.query(Candidate.id, Candidate.name, Candidate.party, db.func.count(Vote.id).label('votes'))
        .outerjoin(Vote, (Vote.candidate_id == Candidate.id) & (Vote.election_id == election_id))
        .filter(Candidate.election_id == election_id)
        .group_by(Candidate.id)
        .all()
    )
    return jsonify([
        {'candidate_id': cid, 'name': name, 'party': party, 'votes': votes}
        for cid, name, party, votes in counts
    ])


@app.route('/api/results/<int:election_id>', methods=['POST'])
def api_set_results(election_id):
    Election.query.get_or_404(election_id)
    data = request.get_json(silent=True)
    if not data or 'results' not in data or not isinstance(data['results'], list):
        return jsonify({'error': 'results list required'}), 400
    # Upsert manual results
    for item in data['results']:
        candidate_id = item.get('candidate_id') or item.get('candidateId')
        votes = int(item.get('votes', 0))
        cand = Candidate.query.get(candidate_id)
        if not cand or cand.election_id != election_id:
            return jsonify({'error': f'invalid candidate {candidate_id} for election'}), 400
        existing = Result.query.filter_by(candidate_id=candidate_id, election_id=election_id).first()
        if existing:
            existing.votes = votes
        else:
            db.session.add(Result(election_id=election_id, candidate_id=candidate_id, votes=votes))
    db.session.commit()
    return jsonify({'message': 'results saved'})


# ----------- Admin Routes -----------
@app.route('/admin-dashboard')
def admin_dashboard():
    return render_template('admin-dashboard.html')

@app.route('/admin-elections')
def admin_elections():
    return render_template('admin-elections.html')

# Admin approvals with optional id parameter
@app.route('/admin-approvals')
def admin_approvals():
    approval_id = request.args.get('id')  # Get ?id= from URL
    return render_template('admin-approvals.html', approval_id=approval_id)

@app.route('/admin-results')
def admin_results():
    return render_template('admin-results.html')


# ----------- Handling login redirects -----------
@app.route('/login', methods=['POST'])
def login():
    role = request.form.get('loginType')

    if role == 'admin':
        return redirect(url_for('admin_dashboard'))
    elif role == 'voter':
        return redirect(url_for('homepage'))
    else:
        return redirect(url_for('index'))


# ----------- Generic dynamic route fallback -----------
# Allows JS to navigate via dynamic page names
@app.route('/<page>')
def render_page(page):
    try:
        return render_template(f'{page}.html')
    except:
        return f"Page '{page}' not found", 404


# ----------- Run the app -----------
if __name__ == '__main__':
    app.run(debug=True)
