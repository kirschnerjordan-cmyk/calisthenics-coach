"""FlexIQ end-to-end QA. Clicks every screen, button and input as a guest and as a signed-in user,
against a fake Supabase server, on a normal, a slow and an offline connection.
Usage: python3 qa.py [filter]"""
import base64, datetime, json, re, sys, time, traceback, threading, http.server, functools, os, urllib.parse
from playwright.sync_api import sync_playwright, expect, TimeoutError as PWTimeout

ROOT = os.environ.get('SITE', os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PORT = int(os.environ.get('PORT', 8799))
BASE = f'http://localhost:{PORT}/calisthenics-coach/'
API = 'https://bucbkcqgsazuvujamvga.supabase.co'
ONLY = sys.argv[1] if len(sys.argv) > 1 else ''
expect.set_options(timeout=6000)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('localhost', PORT), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()

def jwt(sub):
    b = lambda o: base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
    return f"{b({'alg':'none'})}.{b({'sub': sub, 'exp': int(time.time())+3600})}.sig"

def _series(seed, top, days=390):
    import datetime as dt, random
    r = random.Random(seed); end = dt.date(2026, 12, 27); out = {}
    for i in range(days):
        n = int(max(0, r.gauss(top * (1 - i / days) ** 2, top / 4)))
        if n: out[(end - dt.timedelta(i)).isoformat()] = n
    return out
_d = {'newUsers': _series(1, 9), 'cal': _series(2, 60), 'cardio': _series(3, 25), 'steps': _series(4, 14)}
_t = {k: sum(v.values()) for k, v in _d.items()}
STATS = {'users': _t['newUsers'], 'newUsers7d': 61, 'newUsers30d': 240, 'activeUsers7d': 412, 'calLogsAll': _t['cal'], 'calLogs7d': 1, 'cardioLogsAll': _t['cardio'], 'cardioLogs7d': 1, 'goalsReached': _t['steps'], 'guests': 37, 'guests7d': 9, 'daily': _d}

class FakeSupabase:
    queue = 0  # how many requests wait in all, when more than one page of them
    """Answers the app's Supabase calls. delay: seconds; down: network failure; error500: server error."""
    def __init__(self):
        self.users = {'jordan@test.dev': ('password123', 'u-jordan'), 'admin@test.dev': ('password123', 'u-admin')}
        self.said = {}; self.sql021 = True; self.said_down = False; self.rows = {}; self.photos = {}; self.guests = set(); self.requests = []; self.waiting = [{'id': 'm1', 'name': 'Typhoon pull-up', 'kind': 'pull', 'link': 'https://youtu.be/dQw4w9WgXcQ', 'image': None, 'created_at': '2026-12-20T10:00:00Z'}, {'id': 'm2', 'name': 'Blizzard press', 'kind': None, 'link': None, 'image': None, 'created_at': '2026-12-21T10:00:00Z'}]; self.decided = []; self.calls = []; self.stats = STATS; self.delay = 0; self.hang = False; self.down = False; self.error500 = False
    def storage(self, route, req, path, m, sub, ok):
        """The private photo bucket: every account reaches only its own folder."""
        rest = path[len('/storage/v1/object'):]
        if not sub: return ok({'message': 'no'}, 401)
        if rest == '/list/photos':
            pre = json.loads(req.post_data)['prefix'] + '/'
            if not pre.startswith(sub + '/'): return ok([])
            seen = {}
            for k in sorted(self.photos):
                if k.startswith(pre): head, _, tail = k[len(pre):].partition('/'); seen[head] = {'name': head, 'id': None if tail else head}
            return ok(list(seen.values()))
        if m == 'DELETE':
            for k in json.loads(req.post_data)['prefixes']:
                if k.startswith(sub + '/'): self.photos.pop(k, None)
            return ok([])
        key = rest.split('/photos/', 1)[1]
        if not key.startswith(sub + '/'): return ok({'message': 'no'}, 403)
        if m == 'POST' and ('photos18', '1') not in self.said.get(sub, []): return ok({'message': 'new row violates row-level security policy'}, 403)
        if m == 'POST': self.photos[key] = req.post_data_buffer; return ok({'Key': key})
        return route.fulfill(status=200, content_type='image/jpeg', body=self.photos[key]) if key in self.photos else ok({'message': 'gone'}, 404)
    def handle(self, route):
        req = route.request; path = req.url[len(API):]; m = req.method
        self.calls.append((m, path.split('?')[0]))
        if self.hang: return  # never answers, like a dead connection
        if self.delay: time.sleep(self.delay)
        if self.down: return route.abort('internetdisconnected')
        if self.error500: return route.fulfill(status=500, body='{"message":"boom"}')
        body = {} if path.startswith('/storage/') or not req.post_data else json.loads(req.post_data)
        sub = None
        auth = req.headers.get('authorization', '')
        if auth.startswith('Bearer '):
            try: sub = json.loads(base64.urlsafe_b64decode(auth[7:].split('.')[1] + '==')).get('sub')
            except Exception: pass
        ok = lambda o, s=200: route.fulfill(status=s, content_type='application/json', body=json.dumps(o))
        if path.startswith('/auth/v1/token?grant_type=password'):
            u = self.users.get(body.get('email'))
            if not u or u[0] != body.get('password'): return ok({'error_code': 'invalid_credentials'}, 400)
            return ok({'access_token': jwt(u[1]), 'refresh_token': 'r', 'expires_in': 3600, 'user': {'email': body['email']}})
        if path.startswith('/auth/v1/token?grant_type=refresh_token'):
            return ok({'access_token': jwt('u-jordan'), 'refresh_token': 'r', 'expires_in': 3600})
        if path.startswith('/auth/v1/signup'):
            if body.get('email') in self.users: return ok({'error_code': 'user_already_exists'}, 422)
            if body.get('email', '').startswith('broken'): return ok({'error_code': 'unexpected_failure', 'msg': 'Database error saving new user'}, 500)
            uid = 'u-' + body['email'].split('@')[0]; self.users[body['email']] = (body['password'], uid)
            return ok({'access_token': jwt(uid), 'refresh_token': 'r', 'expires_in': 3600, 'user': {'email': body['email']}})
        if path.startswith('/storage/v1/object'): return self.storage(route, req, path, m, sub, ok)
        if path.startswith('/auth/v1/recover'): return ok({})
        if path.startswith('/auth/v1/logout'): return route.fulfill(status=204, body='')
        if path.startswith('/auth/v1/user'): return ok({'email': 'jordan@test.dev'})
        if path.startswith('/rest/v1/user_state'):
            stamp = lambda: datetime.datetime.fromtimestamp((self.rows[sub].get('updatedAt') or 0) / 1000, datetime.timezone.utc).isoformat()
            if m == 'GET': return ok([{'data': self.rows[sub], 'updated_at': stamp()}] if sub in self.rows else [])
            # like the real table: an update only lands on the version it names, and a first save never replaces a row
            if m == 'PATCH':
                want = urllib.parse.unquote(re.search(r'updated_at=eq\.([^&]+)', path).group(1))
                if sub not in self.rows or want != stamp(): return ok([])
            elif sub in self.rows: return ok([], 200)
            self.rows[sub] = body['data']; return ok([{'user_id': sub}], 200 if m == 'PATCH' else 201)
        if path.startswith('/rest/v1/confirmations'):  # supabase/021: only kind and version can be sent, and only the wording in force
            if not self.sql021: return ok({'code': 'PGRST205', 'message': "Could not find the table 'public.confirmations' in the schema cache"}, 404)
            if m == 'GET': return ok([{'kind': k, 'version': v} for k, v in sorted(self.said.get(sub, []))])
            if self.said_down: return ok({'message': 'boom'}, 500)
            assert m == 'POST' and set(body) == {'kind', 'version'} and body['version'] == '1', body
            self.said.setdefault(sub, set()).add((body['kind'], body['version'])); return route.fulfill(status=201, body='')
        if path.startswith('/rest/v1/move_requests'): self.requests.append(body); return route.fulfill(status=201, body='')
        if path.startswith('/rest/v1/rpc/admin_list_move_requests'): return ok(self.waiting) if sub == 'u-admin' else route.fulfill(status=403, json={'code': '42501', 'message': 'not allowed'})
        if path.startswith('/rest/v1/rpc/admin_set_move_request'):
            if sub != 'u-admin': return route.fulfill(status=403, json={'code': '42501', 'message': 'not allowed'})
            self.decided.append((body['request_id'], body['new_status'])); self.waiting = [m for m in self.waiting if m['id'] != body['request_id']]; return route.fulfill(status=204, body='')
        if path.startswith('/rest/v1/rpc/admin_move_requests'): return ok((self.queue or len(self.waiting)) if sub == 'u-admin' else None)
        if path.startswith('/rest/v1/rpc/admin_overview'): return ok({'users': 2} if sub == 'u-admin' else None)
        if path.startswith('/rest/v1/rpc/admin_stats'): return ok(self.stats if sub == 'u-admin' else None)
        if path.startswith('/rest/v1/rpc/guest_ping'): self.guests.add(body['device']); return route.fulfill(status=204, body='')
        if path.startswith('/rest/v1/rpc/guest_forget'): self.guests.discard(body['device']); return route.fulfill(status=204, body='')
        if path.startswith('/rest/v1/rpc/delete_account'): self.rows.pop(sub, None); return route.fulfill(status=204, body='')
        return ok({'message': 'unknown'}, 404)

FIXED = datetime.datetime(2026, 12, 27, 17, 0, tzinfo=datetime.timezone.utc)
RESULTS = []
def record(name, ok, detail=''):
    RESULTS.append((name, ok, detail)); print(('PASS ' if ok else 'FAIL ') + name + (f'  -- {detail}' if detail else ''), flush=True)

class T:
    """One fresh browser context per test."""
    def __init__(self, pw, browser, name, net='fast', sw=False):
        self.name, self.net = name, net
        self.ctx = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, service_workers='allow' if sw else 'block', accept_downloads=True)
        self.fake = FakeSupabase()
        self.ctx.route(API + '/**', self.fake.handle)
        self.p = self.ctx.new_page(); self.errors = []
        # Fixed clock on a Sunday, a training day in the guest sample plan, so results don't depend on today's date.
        self.p.clock.set_system_time(FIXED)
        self.p.on('pageerror', lambda e: self.errors.append(str(e)))
        self.p.on('console', lambda m: self.errors.append('console: ' + m.text) if m.type == 'error' and 'Failed to load resource' not in m.text and 'GPU stall' not in m.text else None)
        self.p.on('dialog', lambda d: (self.errors.append('native dialog: ' + d.message), d.accept()))
        if net == 'slow': self.throttle(True)
    def throttle(self, on):
        cdp = self.ctx.new_cdp_session(self.p)
        cdp.send('Network.enable')
        cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 1500 if on else 0, 'downloadThroughput': 50_000 if on else -1, 'uploadThroughput': 20_000 if on else -1})
        self.fake.delay = 2 if on else 0
    def open(self, hash_=''):
        self.p.goto(BASE + ('#' + hash_ if hash_ else ''), timeout=90000)
        self.p.wait_for_selector('#root > *', timeout=60000)
    # helpers
    def b(self, name, exact=False): return self.p.get_by_role('button', name=name, exact=exact)
    def click(self, name, exact=False): self.b(name, exact).first.click()
    def see(self, text): expect(self.p.get_by_text(text).first).to_be_visible(timeout=15000)  # slow test machines draw the 3D figure in software
    def gone(self, text): expect(self.p.get_by_text(text)).to_have_count(0)
    def fill(self, label, v): self.p.get_by_label(re.compile('^' + re.escape(label))).first.fill(v)
    def sheet(self): return self.p.get_by_role('dialog')
    def close_sheet(self): self.sheet().get_by_role('button', name='Close').click(); expect(self.sheet()).to_have_count(0)
    def section(self, name):
        """Weights, Skills (calisthenics), Cardio and Stretch open from the Train tab; anything else is a tab or the profile icon."""
        if name in ('Weights', 'Skills', 'Cardio', 'Stretch'):
            self.p.get_by_role('link', name='Train', exact=True).click(); self.p.locator(f'a.traincard[href="#/{name.lower()}"]').click()
        else: self.p.get_by_role('link', name=name, exact=True).click()
    def agree(self, p=None):
        """Ticks the box of the safety question on screen and agrees."""
        p = p or self.p; box = p.locator('.waiver .check input').last; expect(box).not_to_be_checked(); b = p.get_by_role('button', name='I agree'); expect(b).to_be_disabled(); box.check(); b.click(); expect(p.locator('.waiver')).to_have_count(0)
    def agree_if_asked(self):
        """For tests that go through many moves, where only some ask the safety question."""
        self.p.wait_for_timeout(300)
        if self.p.locator('.waiver').count(): self.agree()
    def as_guest(self): self.p.locator('.auth-guest .check input').check(); self.click('Try as a guest')
    def guest(self):
        self.open(); self.as_guest(); self.see('Start workout')
    def seed(self):
        self.fake.rows['u-jordan'] = {'updatedAt': 1, 'setupDone': True, 'profile': {'name': 'Jordan', 'weightKg': 75, 'heightCm': 180}, 'calDays': [1, 3, 5], 'cardioDays': [2, 6], 'skillOrder': ['pullup'], 'logs': [], 'bw': [], 'running': {'runs': []}, 'skills': {}, 'sessions': {}, 'rx': {}, 'settings': {}}
    def signin(self, email='jordan@test.dev', setup_done=True):
        if setup_done:
            self.fake.rows['u-jordan'] = {'updatedAt': 1, 'setupDone': True, 'profile': {'name': 'Jordan', 'weightKg': 75, 'heightCm': 180}, 'calDays': [1, 3, 5], 'cardioDays': [2, 6], 'skillOrder': ['pullup'], 'logs': [], 'bw': [], 'running': {'runs': []}, 'skills': {}, 'sessions': {}, 'rx': {}, 'settings': {}}
            self.fake.rows['u-admin'] = dict(self.fake.rows['u-jordan'])
        self.open(); self.fill('Email', email); self.p.locator('input[type=password]').fill('password123'); self.b('Sign in', True).last.click()
    def overflow(self):
        return self.p.evaluate('document.documentElement.scrollWidth > window.innerWidth + 1')
    def done(self, ok=True, detail=''):
        errs = [e for e in self.errors if 'net::' not in e and 'ERR_INTERNET' not in e]
        if errs: ok, detail = False, (detail + ' | errors: ' + '; '.join(errs[:3])).strip(' |')
        record(f'[{self.net}] {self.name}', ok, detail); self.ctx.close()

TESTS = []
def test(name, nets=('fast',), sw=False):
    def deco(fn): TESTS.append((name, fn, nets, sw)); return fn
    return deco

@test('coach: own section, says it is not available yet, no chat box')
def _(t):
    t.guest(); expect(t.p.locator('.tabbar a')).to_have_count(5); t.p.get_by_role('link', name='Coach Max').click(); t.see('Not available yet'); t.see('What Coach Max will do')
    t.p.get_by_role('link', name='Home').click(); t.see('This week'); t.p.get_by_role('link', name='Coach Max').click()
    expect(t.p.locator('main.coach input, main.coach textarea')).to_have_count(0); assert not t.overflow()
    t.p.screenshot(path='/tmp/coach-phone.png')
    t.p.set_viewport_size({'width': 1280, 'height': 800}); t.p.screenshot(path='/tmp/coach-desk.png')
    t.done()

@test('train: the four sections open from one tab, the back arrow returns, and Skills keeps its own tab')
def _(t):
    t.guest(); train = t.p.get_by_role('link', name='Train', exact=True); train.click(); expect(t.p.locator('a.traincard b')).to_have_text(['Weights', 'Calisthenics', 'Cardio', 'Stretching'])
    assert not t.overflow(); t.p.wait_for_timeout(400); assert t.p.evaluate("[...document.querySelectorAll('.traincard img')].every(i => i.complete && i.naturalWidth > 0)"), 'a picture is missing'; t.p.screenshot(path='/tmp/train.png')
    t.p.locator('a.traincard', has_text='Calisthenics').click(); expect(t.p.get_by_role('heading', level=1)).to_have_text('Skills'); expect(t.p.get_by_role('link', name='Skills', exact=True)).to_have_attribute('aria-current', 'page'); expect(train).not_to_have_attribute('aria-current', 'page')
    train.click(); t.p.get_by_role('link', name='Skills', exact=True).click(); t.see('My paths'); t.see('Find a skill'); train.click()
    for name in ['Weights', 'Cardio', 'Stretching']:
        t.p.locator('a.traincard', has_text=name).first.click(); expect(t.p.get_by_role('heading', level=1)).to_have_text(name); expect(train).to_have_attribute('aria-current', 'page'); expect(t.p.get_by_role('link', name='Profile')).to_be_visible()
        t.click('Back', True); expect(t.p.get_by_role('heading', level=1)).to_have_text('Train')

@test('cardio: every activity that is one movement shows its own moving figure')
def _(t):
    t.guest(); t.section('Cardio'); t.b('Set up a live run', True).click(); sheet = t.sheet()
    for name, fig in [('Run', 'c_run'), ('Walk', 'c_walk'), ('Cycle', 'c_bike'), ('Swim', 'c_swim'), ('Hike', 'c_hike'), ('Row', 'c_row'), ('Elliptical', 'c_elliptical'), ('Stairs', 'c_stairs'), ('Jump rope', 'c_rope')]:
        sheet.get_by_role('radio', name=name, exact=True).click()
        expect(sheet.locator(f'figure.demo[data-demo={fig}][data-state=on]')).to_be_visible(timeout=30000)
    assert not t.overflow(); t.p.screenshot(path='/tmp/cardio-figure.png')
    sheet.get_by_role('radio', name='HIIT', exact=True).click(); expect(sheet.locator('figure.demo')).to_have_count(0)

# ---------- Sign-in screen ----------
@test('weights: library, own workout, rest timer, last time, missing lift, no near-match video')
def _(t):
    t.guest(); p = t.p; B = lambda n, **k: p.get_by_role('button', name=n, **k); row = lambda n: p.locator('.liftpick', has_text=n).first
    t.section('Weights'); t.see('Exercise library'); B('Browse the library').click()
    p.get_by_label('Find an exercise').fill('squat'); row('Barbell back squat').click(); t.agree()
    expect(p.locator('figure.demo[data-state=on]')).to_be_visible(timeout=20000); t.see('How to do it'); assert not t.overflow(), 'lift page scrolls sideways'
    B('Close').last.click(); p.get_by_label('Find an exercise').fill('machine bench'); row('Machine Bench Press').click(); expect(p.locator('.sheet figure.demo')).to_have_attribute('data-demo', 'w_machine_bench_press'); t.gone('No video yet.')
    B('Close').last.click(); p.get_by_label('Find an exercise').fill(''); B('Equipment and type').click(); B('Medicine ball', exact=True).click(); t.see('17 exercises')
    p.go_back(); B('Build a workout').click(); p.get_by_label('Find an exercise').fill('bench press'); row('Barbell bench press').click()
    B('Add a lift').click(); p.get_by_label('Find an exercise').fill('viking press'); t.see('We don’t have “viking press” yet.'); B('Add “viking press”').click()
    p.get_by_label('Workout name').fill('Push day'); B('Save workout').click(); B('Start Push day').click()
    p.get_by_label('Barbell bench press set 1 reps').fill('8'); p.get_by_label('Barbell bench press set 1 weight in kg').fill('60')
    B(re.compile('Barbell bench press set 1 done')).click(); expect(p.locator('.restbar [role=timer]')).to_be_visible(); B('Skip rest').click(); expect(p.locator('.restbar')).to_have_count(0)
    B('Close').last.click(); t.see('Session in progress'); B('Continue').click(); B('Finish and save').click(); t.see('1 lift · 1 set · 480 kg lifted')
    B('Start Push day').click(); t.see('Last time:'); expect(p.get_by_label('Barbell bench press set 1 reps')).to_have_attribute('placeholder', '8')
    B(re.compile('Barbell bench press set 1 done')).click(); expect(p.get_by_label('Barbell bench press set 1 weight in kg')).to_have_value('60'); B('Skip rest').click(); B('Finish and save').click(); t.see('2 sessions')
@test('weights signed in: workout, request to admin, sync, reload, draft kept, second device', nets=('fast', 'slow'))
def _(t):
    t.signin(); t.see('Hi, Jordan'); p = t.p; B = lambda n, **k: p.get_by_role('button', name=n, **k); row = lambda n: p.locator('.liftpick', has_text=n).first
    t.section('Weights'); B('Build a workout').click(); p.get_by_label('Find an exercise').fill('bench press'); row('Barbell bench press').click(); t.agree()
    B('Add a lift').click(); p.get_by_label('Find an exercise').fill('viking press'); t.see('We don’t have “viking press” yet.'); B('Add “viking press” and send it').click(); t.see('We’ve been sent it')
    assert t.fake.requests and t.fake.requests[-1]['name'] == 'viking press' and t.fake.requests[-1]['kind'] == 'weights', t.fake.requests
    p.get_by_label('Workout name').fill('Push day'); B('Save workout').click(); B('Start Push day').click()
    p.get_by_label('Barbell bench press set 1 reps').fill('8'); p.get_by_label('Barbell bench press set 1 weight in kg').fill('60'); B(re.compile('Barbell bench press set 1 done')).click()
    expect(p.locator('.restbar [role=timer]')).to_be_visible(); p.get_by_label('Rest after each set of Barbell bench press').select_option('60'); B('Skip rest').click()
    p.get_by_label('viking press set 1 reps').fill('10'); B(re.compile('viking press set 1 done')).click(); B('Skip rest').click(); B('Finish and save').click(); t.see('2 lifts · 2 sets · 480 kg lifted')
    expect(p.locator('.pill').first).to_contain_text('Saved', timeout=30000)
    row_ = t.fake.rows['u-jordan']; assert len(row_['weights']) == 1 and row_['liftPlans'][0]['name'] == 'Push day' and row_['myLifts'] == ['viking press'] and row_['liftRest'] == {'barbell bench press': 60}, {k: row_.get(k) for k in ('weights', 'liftPlans', 'myLifts', 'liftRest')}
    # a session in progress survives a reload
    B('Start Push day').click(); t.see('Last time:'); B(re.compile('Barbell bench press set 1 done')).click(); expect(p.get_by_label('Barbell bench press set 1 weight in kg')).to_have_value('60'); B('Skip rest').click()
    p.reload(); p.wait_for_selector('#root > *'); t.see('Session in progress'); t.see('1 set done'); B('Continue').click(); expect(p.get_by_label('Barbell bench press set 1 reps')).to_have_value('8'); B('Finish and save').click(); t.see('2 sessions')
    # the rest of the app counts it
    p.get_by_role('link', name='Home').click(); B(re.compile('week streak')).click(); t.see('Push day'); t.see('Barbell bench press: 8 reps × 60 kg'); t.close_sheet()
    p.get_by_role('link', name='Progress').click(); t.see('2 weights'); assert not t.overflow(), 'progress scrolls sideways'
    # a second device gets everything from the account
    expect(p.locator('.pill').first).to_contain_text('Saved', timeout=30000); p.evaluate('localStorage.clear()'); t.open()
    t.fill('Email', 'jordan@test.dev'); p.locator('input[type=password]').fill('password123'); t.b('Sign in', True).last.click(); t.see('Hi, Jordan')
    t.section('Weights'); t.see('Push day'); t.see('2 sessions'); B('Start Push day').click(); expect(p.get_by_label('Barbell bench press set 1 reps')).to_have_attribute('placeholder', '8')
    expect(p.get_by_label('Rest after each set of Barbell bench press')).to_have_value('60'); B('Discard').click(); expect(t.sheet()).to_have_count(0)
@test('auth: validation, modes, eye toggle', nets=('fast', 'slow'))
def _(t):
    t.open()
    t.b('Sign in', True).last.click(); t.see('Enter a valid email address.'); t.see('Passwords have at least 8 characters.')
    t.fill('Email', 'not-an-email'); t.p.locator('input[type=password]').fill('short'); t.b('Sign in', True).last.click(); t.see('Enter a valid email address.')
    eye = t.b('Show password'); eye.click(); expect(t.p.locator('#root input[type=text]').last).to_be_visible(); t.b('Hide password').click()
    t.click('Forgot password?'); t.see('Reset your password'); t.fill('Email', 'jordan@test.dev'); t.click('Email me a reset link'); t.see('a reset link is on its way')
    t.click('Back to sign in'); t.click('Create account'); t.see('Create your account'); t.see('at least 8 characters')
    t.fill('Email', 'broken@x.com'); t.p.locator('input[type=password]').fill('password123'); t.b('Create account', True).last.click(); t.see('too easy to guess'); t.see('Tick both boxes')
    t.p.locator('input[type=password]').fill('copper-lamp-42'); t.b('Create account', True).last.click(); t.see('Tick both boxes')
    assert not any(c[1] == '/auth/v1/signup' for c in t.fake.calls), 'sign-up was sent without consent'
    boxes = t.p.locator('.agree .check'); expect(boxes).to_have_count(2); expect(boxes.first).to_contain_text('I am 18 or older, or I am at least 13'); assert boxes.first.locator('a').evaluate_all("l => l.map(a => a.hash)") == ['#/terms', '#/privacy']
    for box in t.p.locator('.agree input').all(): box.check()
    t.b('Create account', True).last.click(); t.see('We couldn’t create your account just now.')
    t.fill('Email', 'jordan@test.dev'); t.b('Create account', True).last.click(); t.see('already has an account')
    t.click('Back to sign in'); t.fill('Email', 'jordan@test.dev'); t.p.locator('input[type=password]').fill('wrongpass1'); t.b('Sign in', True).last.click(); t.see('don’t match')
    assert not t.overflow(), 'page scrolls sideways'
    tops = t.p.evaluate("[...document.querySelectorAll('.perks li')].map(li => li.offsetTop)"); assert len(tops) == 5 and len(set(tops)) == 1, f'the five pills are not on one row: {tops}'
    for w in (360, 320, 1280):
        t.p.set_viewport_size({'width': w, 'height': 800}); assert not t.overflow(), f'page scrolls sideways at {w}px'

@test('auth: sign in with server unreachable')
def _(t):
    t.seed(); t.open(); t.fake.down = True
    t.fill('Email', 'jordan@test.dev'); t.p.locator('input[type=password]').fill('password123'); t.b('Sign in', True).last.click(); t.see('Can’t reach the server')
    t.fake.down = False; t.b('Sign in', True).last.click(); t.see('Hi, Jordan')

@test('auth: sign in when server hangs (very slow network)')
def _(t):
    t.open(); t.fake.hang = True
    t.fill('Email', 'jordan@test.dev'); t.p.locator('input[type=password]').fill('password123'); t.b('Sign in', True).last.click()
    t.see('One moment')
    expect(t.p.get_by_text(re.compile('too slow|Can’t reach the server'))).to_be_visible(timeout=30000)
    expect(t.b('Sign in', True).last).to_be_enabled()

@test('auth: server error 500')
def _(t):
    t.open(); t.fake.error500 = True
    t.fill('Email', 'jordan@test.dev'); t.p.locator('input[type=password]').fill('password123'); t.b('Sign in', True).last.click(); t.see('Something went wrong on our side')

@test('forms: an error clears once you fix the field')
def _(t):
    t.guest(); t.p.get_by_role('link', name='Progress').click(); t.click('Add weigh-in'); t.click('Save weigh-in')
    expect(t.p.locator('.sheet .err')).to_have_count(1); t.fill('Body weight (kg)', '7'); expect(t.p.locator('.sheet .err')).to_have_count(0)
    t.fill('Body weight (kg)', ''); t.click('Save weigh-in'); expect(t.p.locator('.sheet .err')).to_have_count(1)

@test('undo: only the newest change can be undone')
def _(t):
    t.guest(); t.p.get_by_role('link', name='Progress').click()
    for kg in ['70', '71']:
        t.click('Add weigh-in'); t.fill('Body weight (kg)', kg); t.click('Save weigh-in')
    t.p.get_by_role('button', name=re.compile('Delete the weigh-in')).first.click(); t.see('Weigh-in deleted.')
    t.p.get_by_role('button', name=re.compile('Delete the weigh-in')).first.click() if t.p.get_by_role('button', name=re.compile('Delete the weigh-in')).count() else None
    expect(t.b('Undo')).to_have_count(1)
    t.p.get_by_role('link', name='Profile').click(); t.p.get_by_text('Vibration').click(); t.b('Undo').click()
    t.see('can’t be undone any more')

# ---------- Guest: Home and workout runner ----------
@test('home: week strip, day sheets, train anyway', nets=('fast', 'slow'))
def _(t):
    t.guest()
    for btn in t.p.locator('nav.week button').all():
        btn.click(); expect(t.sheet()).to_be_visible(); t.close_sheet()
    t.p.locator('nav.week button').first.click(); t.p.keyboard.press('Escape'); expect(t.sheet()).to_have_count(0)
    assert not t.overflow(), 'home scrolls sideways'

@test('workout: every control in the runner', nets=('fast', 'slow'))
def _(t):
    t.guest(); t.click('Start workout'); t.see('Set 1 of')
    reps = t.p.locator('.setcard input').first
    for bad in ['', 'abc', '-3', '9999']:
        reps.fill(bad); t.click('Done set'); expect(t.p.locator('.setcard .err').first).to_be_visible()
    reps.fill('5'); t.p.locator('.setcard button[aria-label^="More"]').first.click(); expect(reps).to_have_value('6')
    t.p.locator('.setcard button[aria-label^="Less"]').first.click(); expect(reps).to_have_value('5')
    t.p.get_by_text('How to do it').first.click() if t.p.get_by_text('How to do it').count() else None
    t.click('Done set'); expect(t.p.get_by_role('timer')).to_be_visible()
    t.click('15 seconds more'); t.click('15 seconds less')
    t.b('Pause', True).last.click(); t.b('Resume', True).last.click()
    t.p.locator('.restcard .iconbtn').first.click()
    t.click('Skip', True)
    t.b('Pause').first.click(); t.see('Paused'); t.click('Resume workout')
    t.click('Skip this exercise'); t.see('Set 1 of')
    t.click('Exit'); t.see('Leave this workout?'); t.click('Keep going'); expect(t.sheet()).to_have_count(0)
    t.click('Exit'); t.click('Save progress and exit'); t.see('Saved for today'); t.click('Back to Home')
    t.see('Partly done')
    t.p.locator('nav.week button.today').click(); expect(t.sheet().get_by_role('button', name='Delete this workout')).to_be_visible()
    t.sheet().get_by_role('button', name='Delete this workout').click(); t.see('Workout deleted.'); t.click('Undo'); t.see('Partly done')

@test('sound: a finished set rings once, the end of a rest rings three times, and the volume slider changes how loud it is')
def _(t):
    t.ctx.route('**/figure.js*', lambda r: r.abort())
    heard = lambda: t.p.evaluate('window.flexiqHeard.map(h => [h.rings, Math.round(h.gain * 1000) / 1000])')
    def wait(n):
        for _ in range(60):
            if t.p.evaluate('window.flexiqHeard.length') >= n: break
            t.p.wait_for_timeout(250)
        assert t.p.evaluate('window.flexiqHeard.length') == n, f'expected {n} sounds, heard {heard()}'
    t.guest(); t.click('Start workout'); t.see('Set 1 of'); t.click('Done set'); expect(t.p.get_by_role('timer')).to_be_visible()
    wait(1); assert heard() == [[1, 0.49]], heard()  # one ring at the starting volume of 70
    for _ in range(6): t.click('15 seconds less')
    wait(2); assert heard()[1] == [3, 0.49], heard()  # the rest ran out: three rings
    t.see('Set 2 of'); t.click('Exit'); t.click('Save progress and exit'); t.click('Back to Home')
    t.p.get_by_role('link', name='Profile').click(); vol = t.p.locator('#volume'); expect(vol).to_have_value('70')
    vol.fill('20'); wait(3); assert heard()[2] == [1, 0.04], heard(); t.see('20%')
    vol.fill('100'); wait(4); assert heard()[3] == [1, 1], heard()
    vol.fill('0'); t.see('0%'); t.p.wait_for_timeout(400); assert len(heard()) == 4, 'volume 0 still made a sound'
    vol.fill('100'); wait(5)
    t.p.get_by_role('link', name='Home').click(); t.click(re.compile('Start workout|Train anyway|Continue')); t.see('Set 1 of'); t.click('Done set'); wait(6); assert heard()[5] == [1, 1], heard()
    t.p.locator('.restcard .iconbtn').first.click(); t.click('Skip', True); t.click('Done set'); t.p.wait_for_timeout(400); assert len(heard()) == 6, 'sound was off but a set still rang'

@test('workout: finish a whole session, exit without saving')
def _(t):
    t.guest(); t.click('Start workout'); t.click('Done set'); t.see('Rest'); t.open('/'); t.see('Resume workout'); t.click('Resume workout')
    for _ in range(400):
        if t.p.get_by_text('Nice work').count(): break
        t.p.wait_for_selector('.restcard, .setcard, .tiles', timeout=10000)
        if t.p.locator('.restcard').count(): t.click('Skip', True); continue
        if t.p.locator('.setcard').count(): t.click('Done set')
    t.see('Nice work'); t.click('Back to Home'); t.see('Done for today')
    t.click('Train anyway'); start = t.sheet().get_by_role('button', name=re.compile('^Start ')).first; start.click()
    t.click('Exit'); t.see('Today') if not t.p.get_by_text('Leave this workout?').count() else t.click('Exit without saving')

@test('stretch: pick a muscle and the app builds the routine', nets=('fast', 'slow'))
def _(t):
    t.guest(); t.open('/stretch'); t.see('Stretch a muscle'); assert not t.b('Start · about').count(), 'nothing to start until an area is picked'
    t.click('Glutes'); t.see('Glute bridge'); t.see('Lying figure four'); expect(t.p.get_by_role('button', name='Glutes')).to_have_attribute('aria-pressed', 'true')
    card = t.p.locator('section.card', has=t.p.get_by_role('group', name='Areas to stretch'))
    assert card.locator('.stretchrow').count() == 4 and card.locator('.stretchrow .thumb img').count() == 4, 'every chosen stretch has its picture'
    t.click('Hamstrings'); expect(card.locator('.stretchrow')).to_have_count(7); t.click('Hamstrings'); expect(card.locator('.stretchrow')).to_have_count(4)
    t.click('Start · about'); t.see('Glutes stretch'); t.see('Lying figure four'); assert not t.overflow()
    t.click('Exit'); t.see('Stretch a muscle')

@test('stretch: every control, finish, streak, exit early', nets=('fast', 'slow'))
def _(t):
    t.guest(); assert not t.p.get_by_text('Daily stretch').count(); t.section('Stretch'); assert not t.p.get_by_text('Daily stretch').count()
    for name, n in [('Upper body', 8), ('Lower body', 8), ('Full body', 11)]:
        t.click(name, True); expect(t.p.locator('.stretchlist li')).to_have_count(n)
    t.click('Glutes', True); expect(t.b('Full body', True)).to_have_attribute('aria-pressed', 'false'); expect(t.p.locator('.stretchlist li')).to_have_count(4)
    t.click('Full body', True); expect(t.b('Glutes', True)).to_have_attribute('aria-pressed', 'false'); assert not t.overflow(); t.p.screenshot(path='/tmp/stretch.png')
    t.click('Start · about'); t.see('1 of'); t.see('Neck circles')
    expect(t.b('Back', True)).to_be_disabled()
    t.click('Pause', True); v = t.p.get_by_role('timer').inner_text(); t.p.wait_for_timeout(1500); assert t.p.get_by_role('timer').inner_text() == v, 'timer kept running while paused'
    t.click('Resume', True); t.p.wait_for_timeout(1300); assert t.p.get_by_role('timer').inner_text() != v, 'timer did not resume'
    t.click('Next', True); t.see('Doorway chest stretch'); t.click('Back', True); t.see('Neck circles')
    t.click('Next', True); t.see('Left arm'); t.click('Next', True); t.see('Right arm')
    t.p.locator('.runner-top .iconbtn').click(); t.p.locator('.runner-top .iconbtn').click()
    while not t.b('Finish', True).count(): t.click('Next', True)
    t.click('Finish'); t.see('Nice and loose'); t.click('Back to Home'); t.section('Stretch'); t.see('Done for today')
    t.click('Stretch calendar'); t.see('1 stretch day'); t.see('Stretched'); t.see('Neck circles:'); t.close_sheet()
    assert not t.overflow()

@test('stretch: timer moves on by itself; early exit after half counts')
def _(t):
    t.ctx.route('**/figure.js*', lambda r: r.abort())  # fast-forwarding the clock would draw thousands of 3D frames
    t.guest(); t.p.clock.install(time=FIXED); t.p.reload(); t.section('Stretch')
    t.click('Upper body', True); t.click('Start · about'); t.see('Neck circles')
    t.p.clock.pause_at(t.p.evaluate('Date.now()') / 1000 + 2)  # from here time moves only when told to, however slow this machine is
    t.p.clock.run_for(31000); t.see('Arm circles'); t.p.clock.run_for(31000); t.see('Left arm'); t.p.clock.run_for(31000); t.see('Right arm')
    for _ in range(3): t.click('Next', True)
    t.click('Exit'); t.see('Stretch saved for today.'); t.see('Done for today')

@test('stretch: your own stretches in your own routine', nets=('fast', 'slow'))
def _(t):
    t.guest(); t.section('Stretch'); t.see('My routines'); t.click('New routine')
    t.click('Save routine'); t.see('Add at least one stretch.')
    t.fill('Routine name', 'Shoulder rehab'); t.click('Add your own stretch'); t.click('Add to routine'); t.see('Give the stretch a name.')
    t.fill('Stretch name', 'Sleeper stretch'); t.fill('Seconds', '2'); t.click('Add to routine'); t.see('Hold must be 5 to 600 seconds.')
    t.fill('Seconds', '20'); t.fill('Instructions', 'Lie on the sore side.'); t.click('Add to routine')
    t.click('Add your own stretch'); t.fill('Stretch name', 'Band pull apart'); t.p.get_by_role('radio', name='Reps').click(); t.fill('Times through', '2'); t.click('Add to routine')
    t.p.get_by_text('Add one from the list').click(); t.click('Add Cat-cow'); t.click('Move Cat-cow up'); t.click('Save routine')
    card = t.p.get_by_role('region', name='Shoulder rehab'); expect(card.locator('.stretchlist li')).to_have_count(3); expect(card).to_contain_text('10 reps × 2')
    t.see('Shoulder rehab'); t.click('Start Shoulder rehab'); t.see('1 of 4'); t.see('Sleeper stretch'); t.see('Lie on the sore side.')
    t.click('Next', True); t.see('Cat-cow'); t.click('Next', True); t.see('10 reps'); t.see('Set 1 of 2'); expect(t.b('Pause', True)).to_have_count(0)
    t.click('Start timer'); t.p.wait_for_timeout(1300); t.click('Stop', True); assert t.p.get_by_role('timer').inner_text() != '0:00', 'stopwatch did not run'; t.fill('Reps done', '0'); t.click('Next', True); expect(t.p.locator('.stepper .err')).to_contain_text('between 1 and 500'); t.see('Set 1 of 2')
    t.click('Skip', True); t.see('Set 2 of 2'); t.click('Back', True); t.see('Set 1 of 2'); t.fill('Reps done', '7')
    t.click('Next', True); t.see('Set 2 of 2'); t.click('Finish'); t.see('+50 XP'); t.click('Back to Home'); t.see('This week')
    t.section('Stretch'); t.click('Edit Shoulder rehab'); t.click('Edit Sleeper stretch'); t.fill('Stretch name', 'Sleeper hold'); t.click('Save stretch'); expect(t.b('Save routine')).to_be_visible(timeout=90000); t.click('Save routine'); expect(t.p.get_by_role('region', name='Shoulder rehab')).to_contain_text('Sleeper hold', timeout=30000)
    t.click('Delete Shoulder rehab'); t.see('Routine deleted.'); t.click('Undo'); t.see('Shoulder rehab'); assert not t.overflow()
    head = t.p.get_by_role('region', name='Shoulder rehab').locator('.routine-head'); expect(t.p.get_by_role('region', name='Shoulder rehab').locator('.stretchlist')).to_be_hidden()
    head.click(); t.p.get_by_role('region', name='Shoulder rehab').locator('.stretchrow').first.click(); t.see('History'); t.see('No video yet.')
    t.fill('Weight', '2'); t.click('Save weight'); t.see('Weight saved.'); t.close_sheet()
    t.click('New routine'); t.click('Add your own stretch'); t.fill('Stretch name', 'buterfly strech'); t.see('Did you mean:'); t.click('Add to routine'); t.see('Pick what you meant below')
    t.click('Butterfly stretch'); t.see('Found:'); t.click('Add to routine'); t.click('Add your own stretch'); t.fill('Stretch name', 'Zorblax wobble'); t.see('saved without a picture'); t.fill('Weight', '5'); t.click('Add to routine'); t.click('Save routine')

@test('home: the streak opens the history, the level opens the rules')
def _(t):
    t.seed(); t.fake.rows['u-jordan']['logs'] = [{'id': 'a', 'date': '2026-12-21', 'title': 'Pull day', 'entries': [{'exId': 'pullup', 'sets': [{'done': True, 'reps': 5}]}]}]
    t.fake.rows['u-jordan']['running'] = {'runs': [{'id': 'r', 'date': '2026-11-03', 'km': 3, 'sec': 900}]}
    t.open(); t.fill('Email', 'jordan@test.dev'); t.p.locator('input[type=password]').fill('password123'); t.b('Sign in', True).last.click(); t.see('Hi, Jordan')
    t.p.get_by_role('button', name=re.compile('week streak')).click(); t.see('Your history'); t.p.get_by_role('button', name='December 21: Bodyweight').click(); t.see('Pull day'); t.see('5 reps')
    t.click('Previous month'); t.p.get_by_role('button', name='November 3: Cardio').click(); t.see('Run'); expect(t.b('Previous month')).to_be_disabled(); assert not t.overflow()
    t.p.keyboard.press('Escape'); expect(t.sheet()).to_have_count(0)
    t.p.get_by_role('button', name=re.compile('See the levels')).click(); t.see('How you earn XP'); t.see('Every personal record'); t.see('you are here'); assert not t.overflow()

# ---------- Skills ----------
@test('skills: custom skill, tree nodes, path actions', nets=('fast', 'slow'))
def _(t):
    t.guest(); t.section('Skills'); t.see('My paths')
    t.click('New skill'); t.click('Add skill'); t.see('Type the name of a skill.')
    t.fill('Skill name', 'dragon fly'); t.see('Steps to Dragon flag'); expect(t.p.locator('.steplist li')).to_have_count(5); expect(t.p.locator('.steplist .thumb')).to_have_count(5)
    t.fill('Skill name', 'Zorblax'); t.see('What kind of move is it?'); t.click('Add skill'); t.see('Pick what kind of move it is.')
    t.sheet().get_by_role('radio', name='Core').click(); t.see('Steps to Zorblax')
    t.fill('Skill name', 'Stool sit hold'); t.see('Steps to Stool sit hold'); t.click('Edit', True); t.fill('Steps, easiest first', 'one'); t.click('Add skill'); t.see('at least two steps')
    t.fill('Steps, easiest first', 'Tuck hold\nOne leg\nFull'); t.click('Add skill')
    expect(t.p.locator('ol.tree')).to_be_visible(timeout=60000)
    t.see('Stool sit hold'); t.see('Current')
    t.p.locator('.tree .node > button').nth(2).click(); t.fill('Level or reps note', '3 reps'); t.click('Skip to this node'); t.see('Skipped ahead')
    t.p.locator('.tree .node > button').nth(0).click(); t.click('Unskip this node')
    t.p.locator('.tree .node > button').nth(0).click(); t.sheet().get_by_role('button', name='Mark done').click(); t.see('Marked done.')
    t.p.locator('.tree .node > button').nth(0).click(); t.click('Reset this node'); t.see('Node reset.')
    t.click('Pause this path'); t.click('Resume this path')
    t.click('Edit this skill'); t.fill('Skill name', 'Stool sit holds'); t.click('Save changes'); t.see('Stool sit holds')
    t.click('Make this my main goal'); t.click('Remove from my paths'); t.see('removed from your paths'); t.click('Undo')
    t.section('Skills'); expect(t.p.locator('.pathcard').first).to_contain_text('Stool sit holds'); t.p.locator('.pathcard').first.click()
    t.click('Delete this skill'); t.see('deleted')
    expect(t.p.locator('.catgrid button')).to_have_count(8); t.gone('Flexibility')
    assert not t.overflow()

@test('skills: browse by category, type and level, and search', nets=('fast', 'slow'))
def _(t):
    t.guest(); t.section('Skills'); t.see('Find a skill'); total = 0
    for name, sub in [('Push', 'Dips'), ('Pull', 'Levers'), ('Abs & core', 'Hanging abs'), ('Legs', 'Single leg'), ('Handstands', 'Arm balances'), ('Flips & tricks', 'Bar tricks'), ('Plyometrics', 'Box'), ('Rings', 'Pulls & rows')]:
        t.p.locator('.catgrid button').filter(has=t.p.get_by_text(name, exact=True)).click(); expect(t.p.locator('h1')).to_have_text(name)
        n = t.p.locator('.skillcard').count(); total += n; assert n == t.p.locator('.skillcard .thumb').count() and n > 5, (name, n)
        t.p.get_by_role('radio', name=sub, exact=True).click(); expect(t.p.locator('.skillsec')).to_have_count(1); assert 0 < t.p.locator('.skillcard').count() < n
        t.p.get_by_role('radio', name='Intermediate').click(); assert not t.overflow(), name
        t.p.locator('.skillcard').first.click()
        if name == 'Flips & tricks': t.agree()
        expect(t.p.locator('ol.tree')).to_be_visible(); assert t.p.locator('.node').count() == t.p.locator('.node .thumb').count(); assert not t.overflow()
        t.click('Back'); expect(t.p.get_by_role('radio', name=sub, exact=True)).to_have_attribute('aria-checked', 'true')  # back to the same list
        t.click('Back')
    assert total > 140, total
    t.p.get_by_label('Search skills').fill('inverted row'); expect(t.p.locator('.skillcard').first).to_contain_text('Australian row'); t.p.locator('.skillcard').first.click()
    t.click('Add to my paths'); t.see('Remove from my paths'); t.click('Back'); expect(t.p.locator('.skillcard').first).to_contain_text('On my paths')
    t.p.get_by_label('Search skills').fill('zorblax'); t.see('You can add it yourself'); t.click('New skill'); t.see('What kind of move is it?'); t.close_sheet()
    t.p.get_by_label('Search skills').fill(''); t.click('Show all'); expect(t.p.locator('.pathcard').last).to_contain_text('Australian row')

@test('build your own workout from any section, put it on a day, run it, change it and delete it', nets=('fast', 'slow'))
def _(t):
    t.guest(); t.see('My workouts'); t.click('Build a workout'); expect(t.p.locator('h1')).to_have_text('Build a workout')
    t.click('Save workout'); t.see('Add at least one exercise.')
    t.click('Add exercises'); sh = t.sheet()
    sh.get_by_role('radio', name='Push', exact=True).click(); sh.locator('.liftpick').filter(has_text=re.compile('^Push-ups')).first.click()
    sh.get_by_label('Search exercises').fill('strict pull'); expect(sh.locator('.liftpick').first).to_contain_text('Strict pull-ups'); sh.locator('.liftpick').first.click()
    sh.get_by_label('Search exercises').fill('zorblax'); t.see('No exercise called'); sh.get_by_label('Search exercises').fill('')
    for cat, name in [('Plyometrics', 'Box jumps'), ('Rings', 'Ring rows')]:
        sh.get_by_role('radio', name=cat, exact=True).click(); n = sh.locator('.liftrow').count(); assert n > 5 and n == sh.locator('.liftrow .thumb').count(), (cat, n)
        sh.locator('.liftpick').filter(has_text=name).first.click(); assert not t.overflow(), cat
    sh.get_by_role('button', name='Done · 4 exercises').click(); expect(t.p.locator('.buildrow')).to_have_count(4)
    t.fill('Workout name', 'Day 1'); t.click('More: Sets of Push-ups'); t.click('Move Ring rows up'); t.click('Remove Strict pull-ups'); expect(t.p.locator('.buildrow')).to_have_count(3)
    expect(t.p.locator('.buildrow').nth(1)).to_contain_text('Ring rows'); expect(t.p.locator('.buildrow').first).to_contain_text('4 sets'); assert not t.overflow()
    t.b('Sunday', True).click(); t.see('in place of the one from your plan'); t.click('Save workout'); t.see('Workout added to My workouts.')
    expect(t.p.locator('.hero h2')).to_have_text('Day 1'); t.see('my workout'); t.see('3 exercises · Sun'); assert not t.overflow()
    t.click('Start workout'); t.see('Set 1 of 4'); expect(t.p.locator('.setcard h1')).to_have_text('Push-ups'); t.click('Done set'); t.click('Exit'); t.click('Save progress and exit'); t.see('Saved for today'); t.click('Back to Home')
    t.see('Partly done')
    t.click('Edit Day 1'); expect(t.p.locator('h1')).to_have_text('Edit workout'); expect(t.p.locator('.buildrow')).to_have_count(3); t.b('Sunday', True).click(); t.fill('Workout name', 'Jump day'); t.click('Save changes'); t.see('Workout saved.')
    expect(t.p.locator('.hero h2')).not_to_have_text('Jump day'); t.see('Jump day'); t.click('Start Jump day'); t.see('Set 1 of 4'); t.click('Exit')
    # an exercise can also be sent to a workout from its skill step
    t.section('Skills'); t.p.locator('.catgrid button').filter(has=t.p.get_by_text('Rings', exact=True)).click(); t.p.locator('.skillcard').filter(has_text='Ring support hold').click()
    t.p.locator('.tree .node > button').last.click(); t.click('Add to one of my workouts'); t.click('Jump day', True); t.see('added to Jump day'); t.close_sheet()
    t.p.get_by_role('link', name='Home').click(); t.see('4 exercises'); t.click('Edit Jump day'); t.click('Delete this workout'); t.see('Jump day deleted.'); t.gone('Edit Jump day'); t.click('Undo'); t.see('4 exercises')

@test('skills: every new move plays its own figure')
def _(t):
    t.guest(); ids = list(json.load(open(ROOT + '/src/data/skills2.json'))['skills'])
    for k in ids[::9]:
        t.open('/skills/' + k); t.agree_if_asked(); t.p.locator('.node > button').last.click(); t.agree_if_asked(); expect(t.p.locator('.sheet .demo[data-state=on]')).to_be_visible(timeout=60000); expect(t.p.locator('.sheet .demo .note')).to_have_count(0); t.see('How to do it')

@test('skills: log a node from its tree')
def _(t):
    t.guest(); t.open('/skills/pullup')
    btn = t.b('Log it')
    if btn.count(): btn.click(); t.see('Set 1 of'); t.click('Exit')

# ---------- Cardio ----------
@test('cardio: live session, log, edit, delete, goals, charts', nets=('fast', 'slow'))
def _(t):
    t.guest(); t.section('Cardio')
    t.click('More'); t.sheet().get_by_role('radio', name='Walk').click()
    t.sheet().get_by_text('Track distance with GPS').click(); t.sheet().get_by_text('Track distance with GPS').click()
    t.click('Start', True); t.see('Session in progress'); t.p.wait_for_timeout(1200)
    t.click('Pause', True); t.click('Resume', True); t.close_sheet(); t.see('In progress')
    t.click('In progress'); t.click('Finish and save'); t.see('Log cardio')
    t.click('Save session'); t.see('Enter a valid') if False else None
    expect(t.p.locator('.sheet .err, .sheet [role=alert]').first).to_be_visible()
    t.fill('Distance (km)', '0.8'); t.fill('Time (min:sec)', '12:30'); t.click('Save session'); expect(t.sheet()).to_have_count(0)
    t.click('Log a past session'); t.fill('Date', '2099-01-01'); t.fill('Distance (km)', 'x'); t.fill('Time (min:sec)', 'abc'); t.click('Save session')
    t.see('can’t be in the future'); t.fill('Date', '2026-12-23'); t.fill('Distance (km)', '5'); t.fill('Time (min:sec)', '25:00'); t.fill('Notes', 'easy'); t.click('Save session')
    t.see('History'); t.p.locator('ul.list button').first.click(); t.fill('Distance (km)', '5.5'); t.click('Save changes')
    t.p.locator('ul.list button').first.click(); t.sheet().get_by_role('button', name='Delete').click(); t.see('Cardio session deleted.'); t.click('Undo')
    t.p.get_by_text('Time', exact=True).first.click(); t.p.get_by_text('Distance', exact=True).first.click()
    t.p.get_by_role('radiogroup', name='Activity shown').get_by_text('Walk').click(); t.p.get_by_role('radiogroup', name='Activity shown').get_by_text('All').click()
    t.click('Set goals'); t.fill('Run distance goal (km)', 'abc'); t.click('Save goals'); expect(t.p.locator('.sheet .err').first).to_be_visible()
    t.fill('Run distance goal (km)', '5'); t.fill('1 km time goal (min:sec)', '5:00'); t.click('Save goals'); t.see('Running goals')
    t.click('Edit', True); t.fill('Run distance goal (km)', ''); t.fill('1 km time goal (min:sec)', ''); t.click('Save goals'); t.see('Set a running goal')
    t.click('More'); t.click('Start', True); t.click('Discard'); t.click('Keep it'); t.click('Discard'); t.click('Discard session'); t.see('Start a live session')
    assert not t.overflow()

# ---------- Progress ----------
@test('progress: weigh-ins, empty states', nets=('fast', 'slow'))
def _(t):
    t.guest(); t.p.get_by_role('link', name='Progress').click(); t.see('Personal bests')
    t.click('Add weigh-in'); t.click('Save weigh-in'); expect(t.p.locator('.sheet .err').first).to_be_visible()
    t.fill('Body weight (kg)', '-5'); t.click('Save weigh-in'); expect(t.p.locator('.sheet .err').first).to_be_visible()
    t.fill('Date', '2099-01-01'); t.fill('Body weight (kg)', '80'); t.click('Save weigh-in'); t.see('Choose today or an earlier date.')
    t.fill('Date', '2026-12-23'); t.click('Save weigh-in'); t.see('80 kg')
    t.p.get_by_role('button', name=re.compile('Delete the weigh-in')).first.click(); t.see('Weigh-in deleted.'); t.click('Undo'); t.see('80 kg')
    t.click('Go to today'); t.see('Start workout')

# ---------- Profile ----------
@test('profile: forms, settings, export, import, clear', nets=('fast', 'slow'))
def _(t):
    t.guest(); t.p.get_by_role('link', name='Profile').click()
    t.p.get_by_role('button', name=re.compile('^About you')).click(); t.fill('Body weight (kg)', 'heavy'); t.click('Save', True); expect(t.p.locator('.sheet .err').first).to_be_visible()
    t.fill('Name', 'Sam Lee'); t.fill('Body weight (kg)', '70'); t.fill('Height (cm)', '175'); t.click('Save', True); t.see('Sam Lee')
    t.p.get_by_role('button', name=re.compile('^Goals')).click(); t.click('Show all skills'); t.sheet().locator('.chip').first.click(); t.click('Save', True)
    t.p.get_by_role('button', name=re.compile('^Schedule')).click(); t.sheet().locator('.days button, [role=group] button').first.click(); t.click('Save', True)
    for th in ['Light', 'Dark', 'System']: t.p.get_by_text(th, exact=True).first.click()
    t.p.get_by_role('switch', name='Sound').click(); expect(t.p.locator('#volume')).to_have_count(0); t.p.get_by_role('switch', name='Sound').click(); expect(t.p.locator('#volume')).to_be_visible(); t.p.get_by_text('Vibration').click()
    with t.p.expect_download() as d: t.click('Export my data (JSON)')
    path = d.value.path(); exported = open(path).read(); assert '"data"' in exported
    t.p.get_by_text('What is stored, and where').click()
    t.click('Clear all data'); t.click('Keep my data'); t.click('Clear all data'); t.click('Clear everything'); t.see('All data cleared.')
    t.p.locator('input[type=file]').set_input_files({'name': 'bad.json', 'mimeType': 'application/json', 'buffer': b'{"nope":1}'}); t.see('does not look like')
    t.p.locator('input[type=file]').set_input_files({'name': 'x.json', 'mimeType': 'application/json', 'buffer': exported.encode()}); t.see('Data imported.')
    t.see('Sam Lee'); t.click('Sign in'); t.see('Master your')
    assert not t.overflow()

# ---------- Signed in ----------
@test('account: first-time setup, every step', nets=('fast', 'slow'))
def _(t):
    t.signin(setup_done=False)
    t.see('Step 1 of 5'); t.click('Next'); expect(t.p.locator('.err').first).to_be_visible()
    t.fill('Name', 'Jordan'); t.fill('Body weight (kg)', '75'); t.click('Next')
    t.see('Step 2 of 5'); t.p.get_by_role('radiogroup', name='Pull-ups in a row').get_by_role('radio', name='3–4').click(); t.click('Next')
    t.see('Step 3 of 5'); t.click('Skip for now')
    t.see('Step 4 of 5'); t.click('Next'); t.see('You’re set'); t.click('Go to Home'); t.see('Hi, Jordan')
    expect(t.p.locator('.pill')).to_contain_text(re.compile('Saved|Syncing'), timeout=20000)

@test('setup: units, short check, running switch, main goal, Sunday first')
def _(t):
    t.signin(setup_done=False); t.see('Step 1 of 5')
    t.fill('Body weight (kg)', '86'); t.p.get_by_role('radiogroup', name='Weight unit').get_by_text('lb').click()
    expect(t.p.get_by_label('Body weight (lb)')).to_have_value('189.6'); t.fill('Body weight (lb)', '190')
    t.fill('Height (cm)', '190.5'); t.p.get_by_role('radiogroup', name='Height unit').get_by_text('ft').click()
    expect(t.p.get_by_label('Feet')).to_have_value('6'); expect(t.p.get_by_label('Inches')).to_have_value('3')
    t.p.get_by_label('Inches').fill('14'); t.click('Next'); t.see('inches from 0 to 11'); t.p.get_by_label('Inches').fill('3'); t.click('Next')
    t.see('Step 2 of 5'); g = lambda n: t.p.get_by_role('radiogroup', name=re.compile('^' + re.escape(n)))
    expect(t.p.locator('form .field')).to_have_count(4)
    g('Pull-ups in a row').get_by_role('radio', name='0', exact=True).click(); t.see('How long can you hang'); expect(g('Muscle-ups')).to_have_count(0)
    g('How long can you hang').get_by_role('radio', name='30 s').click(); g('Push-ups in a row').get_by_role('radio', name='1–9').click(); expect(g('Parallel bar dips')).to_have_count(0); expect(g('Handstand')).to_have_count(0)
    t.click('Next'); t.see('Step 3 of 5')
    sw = t.p.get_by_role('switch', name='Add running'); expect(sw).to_have_attribute('aria-checked', 'true'); sw.click(); expect(t.p.get_by_label(re.compile('Run distance goal'))).to_have_count(0)
    expect(t.p.locator('.chip.on')).to_have_count(0)  # nothing is chosen for the person
    t.p.locator('.chip', has_text='First strict pull-up').click(); t.p.locator('.chip', has_text='Planche').first.click(); t.see('Which one matters most?')
    t.p.get_by_role('radiogroup', name=re.compile('Which one')).get_by_text('Planche').click()
    sw.click(); t.p.get_by_role('radiogroup', name='Distance unit').get_by_text('Miles').click(); t.fill('Run distance goal (mi)', '3'); t.fill('1 mile time goal (min:sec)', '8:30'); t.click('Next')
    t.see('Step 4 of 5'); assert t.p.locator('.days').first.locator('button').first.inner_text() == 'Sun', 'week does not start on Sunday'
    t.see('Running days'); t.click('Next'); t.see('Main goal'); t.see('Run 3 mi · 1 mile in 8:30'); t.see('First step: Controlled scapular pull-ups')
    t.click('Go to Home'); t.see('Hi'); assert t.p.locator('nav.week button span').first.inner_text() == 'Sun'
    t.p.get_by_role('link', name='Profile').click(); t.see('190 lb · 6′3″')

@test('setup: an advanced person gets the goals they tap, and finished skills are maintained')
def _(t):
    t.signin(setup_done=False); t.click('Skip for now'); g = lambda n: t.p.get_by_role('radiogroup', name=re.compile('^' + re.escape(n)))
    for q, a in [('Pull-ups in a row', '15+'), ('Push-ups in a row', '40+'), ('Bodyweight squats', '30+'), ('Plank hold', '2 min+'), ('Planche', 'Full'), ('Front lever', 'Tuck')]: g(q).get_by_role('radio', name=a, exact=True).click()
    t.click('Next'); t.see('Step 3 of 5'); t.click('Next'); t.see('Pick at least one skill.')
    t.p.locator('.chip', has_text='Planche').first.click(); t.p.locator('.chip', has_text='Front lever').first.click()
    expect(g('Which one matters most?').get_by_role('radio', name='Planche')).to_have_attribute('aria-checked', 'true')
    t.see('Maintain'); add = t.p.get_by_role('button', name=re.compile('^Add (?!running)')); expect(add).to_have_count(1); assert not t.overflow()
    t.click('Next'); t.click('Next'); rows = t.p.locator('.startlist li'); expect(rows).to_have_count(2)
    expect(rows.nth(0)).to_contain_text('Planche'); expect(rows.nth(0)).to_contain_text('Main goal'); expect(rows.nth(0)).to_contain_text('Maintain'); expect(rows.nth(1)).to_contain_text('First step:'); expect(rows.nth(1)).not_to_contain_text('Maintain')
    t.click('Go to Home'); t.see('Hi'); t.p.locator('nav.week button').first.click(); expect(t.sheet()).to_contain_text('Maintain Planche'); expect(t.sheet()).not_to_contain_text('Pull-up')

@test('visuals: every place an exercise appears shows it, and the 3D figure moves', nets=('fast',))
def _(t):
    t.guest(); n = t.p.locator('.exrow').count(); assert n >= 3 and t.p.locator('.exrow .thumb img').count() == n, 'home list is missing pictures'
    t.p.locator('.exrow').first.click(); expect(t.p.locator('.demo[data-state=on]')).to_be_visible(timeout=60000); t.see('How to do it')
    for v in ['Side', 'Front', 'Back', '3D']: t.sheet().get_by_role('radio', name=v, exact=True).click()
    t.click('Slow'); t.click('Full screen'); t.click('Zoom in'); t.click('Zoom out'); t.p.keyboard.press('Escape'); expect(t.sheet()).to_be_visible(); t.close_sheet()
    t.click('Start workout'); expect(t.p.locator('.demo[data-state=on]')).to_be_visible(timeout=60000)
    a = t.p.locator('.demo-stage').screenshot(); t.p.wait_for_timeout(900); b = t.p.locator('.demo-stage').screenshot(); assert a != b or not t.b('Pause the animation').count(), 'the figure is not moving'
    expect(t.p.locator('.demo-map img')).to_be_visible(); assert 1 <= t.p.locator('.demo-mus li').count() <= 4, 'only the main muscles should show'
    t.click('Exit'); t.open('/skills/muscleup'); assert t.p.locator('.node').count() == t.p.locator('.node .thumb').count()
    t.p.locator('.node > button').first.click(); expect(t.p.locator('.sheet .demo[data-state=on]')).to_be_visible(timeout=60000); t.close_sheet()
    # a skill nobody has heard of: offered what it might be, and left without a picture if none fits
    t.open('/skills'); t.click('New skill'); t.fill('Skill name', 'Typhoon pull-up'); t.see('Did you mean:'); t.click('None of these'); t.see('saved without a picture'); t.click('Add skill'); expect(t.p.locator('ol.tree')).to_be_visible()
    assert 0 < t.p.locator('.node .thumb img').count() < t.p.locator('.node').count(), 'known steps keep pictures, the unknown move has none'
    t.p.locator('.node > button').last.click(); t.see('Mark done'); expect(t.p.locator('.sheet .demo')).to_have_count(0); t.close_sheet()
    bad = t.p.evaluate("Promise.all([...document.images].map(i => fetch(i.src).then(r => r.ok ? null : i.src))).then(x => x.filter(Boolean))"); assert not bad, bad

@test('visuals: with data saver on, the 3D figure loads only when tapped')
def _(t):
    asked = []; t.p.on('request', lambda r: asked.append(r.url) if '/fig/' in r.url and '.js' in r.url else None)
    t.ctx.add_init_script("Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true })")
    t.guest(); t.p.locator('.exrow').first.click(); t.see('Tap to load the 3D figure'); expect(t.p.locator('.demo-stage > img')).to_be_visible(); t.p.wait_for_timeout(500); assert asked == [], asked
    t.click('Data saver is on'); expect(t.p.locator('.demo-stage > img')).to_be_visible(); expect(t.p.locator('.demo[data-state=on]')).to_be_visible(timeout=60000); assert any('body.js' in u for u in asked)
    t.close_sheet(); t.p.locator('.exrow').nth(1).click(); expect(t.p.locator('.demo[data-state=on]')).to_be_visible(timeout=60000)  # one tap is enough

@test('visuals: a broken connection keeps the picture and offers a retry')
def _(t):
    t.ctx.route('**/figure.js*', lambda r: r.abort()); t.guest(); t.p.locator('.exrow').first.click(); t.see('Try again'); expect(t.p.locator('.demo-stage > img')).to_be_visible()
    t.ctx.unroute('**/figure.js*'); t.click('Animation didn’t load'); expect(t.p.locator('.demo[data-state=on]')).to_be_visible(timeout=60000)

@test('cardio: fill any two, other activities, calories, miles')
def _(t):
    t.guest(); t.section('Cardio'); t.click('Log a past session'); L = lambda n: t.sheet().get_by_label(re.compile('^' + re.escape(n)))
    L('Distance').fill('5'); L('Time').fill('27:30'); expect(L('Pace')).to_have_value('5:30')
    L('Pace').fill('6:00'); expect(L('Distance')).to_have_value('4.58'); expect(L('Time')).to_have_value('27:30')
    L('Distance').fill('10'); expect(L('Time')).to_have_value('1:00:00'); L('Your body weight').fill('75'); t.sheet().get_by_role('button', name='Save weight').click(); t.see('kcal')
    t.sheet().get_by_role('radio', name='Cycle').click(); L('Distance').fill('20'); L('Speed').fill('24'); expect(L('Time')).to_have_value('50:00'); t.click('Save session'); t.see('24 km/h')
    t.click('Log a past session'); t.sheet().get_by_role('radio', name='Jump rope').click(); expect(L('Distance')).to_have_count(0); L('Time').fill('15:00'); t.sheet().get_by_role('radio', name='Hard').click(); t.click('Save session'); t.see('Jump rope')
    t.click('Log a past session'); t.sheet().get_by_role('radio', name='Other').click(); L('Time').fill('60:00'); t.click('Save session'); t.see('Give it a name'); L('What did you do').fill('Tennis'); t.click('Save session'); t.see('Tennis')
    t.p.get_by_role('link', name='Profile').click(); t.p.get_by_role('radiogroup', name='Distance unit').get_by_text('miles').click(); t.section('Cardio'); t.see('12.43 mi'); t.see('mph')
    t.p.get_by_text('Calories', exact=True).first.click(); assert not t.overflow()

@test('account: sync, offline edits, reconnect, sign out', nets=('fast', 'slow'))
def _(t):
    t.signin(); t.see('Hi, Jordan'); expect(t.p.locator('.pill').first).to_contain_text('Saved', timeout=20000)
    t.ctx.set_offline(True); t.fake.down = True
    t.p.get_by_role('link', name='Progress').click(); t.click('Add weigh-in'); t.fill('Body weight (kg)', '76'); t.click('Save weigh-in')
    expect(t.p.locator('.pill').first).to_contain_text(re.compile('ffline'), timeout=10000)
    t.ctx.set_offline(False); t.fake.down = False; t.p.evaluate("window.dispatchEvent(new Event('online'))")
    expect(t.p.locator('.pill').first).to_contain_text('Saved', timeout=30000)
    assert any(r.get('bw') for r in t.fake.rows.values()), 'weigh-in never reached the server'
    t.p.get_by_role('link', name='Profile').click(); t.click('Sign out'); t.see('Master your')

@test('account: server error shows Retry pill')
def _(t):
    t.signin(); t.see('Hi, Jordan'); expect(t.p.locator('.pill').first).to_contain_text('Saved', timeout=20000)
    t.fake.error500 = True; t.p.get_by_role('link', name='Profile').click(); t.p.get_by_text('Vibration').click()
    expect(t.b(re.compile('Retry'))).to_be_visible(timeout=10000); t.fake.error500 = False; t.b(re.compile('Retry')).click()
    expect(t.p.locator('.pill').first).to_contain_text('Saved', timeout=15000)

@test('account: admin card, run setup again, delete account')
def _(t):
    t.signin('admin@test.dev'); t.see('Hi, Jordan'); expect(t.p.get_by_role('link', name='Admin')).to_be_visible(); t.p.get_by_role('link', name='Profile').click()
    t.click('Run setup again'); t.see('Step 1 of 5'); expect(t.p.get_by_label(re.compile('^Body weight'))).to_have_value('75')
    expect(t.p.locator('nav.tabbar')).to_have_count(0)
    t.click('Cancel'); expect(t.p.get_by_role('link', name='Admin')).to_be_visible()
    t.click('Run setup again'); t.click('Next'); t.click('Next'); t.click('Next'); t.click('Next'); t.click('Back to Profile'); expect(t.p.get_by_role('link', name='Admin')).to_be_visible()
    if True:
        t.click('Delete account'); expect(t.b('Delete my account')).to_be_disabled(); t.click('Keep my account')
        t.click('Delete account'); t.fill('Type DELETE to confirm', 'DELETE'); t.click('Delete my account'); t.see('Master your')

@test('skills: a move we don\'t know can come with a YouTube link or a screenshot', nets=('fast', 'slow'))
def _(t):
    import io
    from PIL import Image
    buf = io.BytesIO(); Image.new('RGB', (1600, 900), (40, 90, 160)).save(buf, 'PNG')
    def unknown(name):
        t.open('/skills'); t.click('New skill'); t.fill('Skill name', name)
        expect(t.p.get_by_text('Did you mean:').or_(t.p.get_by_text('saved without a picture')).first).to_be_visible(timeout=60000)
        if t.b('None of these').count(): t.click('None of these')
        t.see('saved without a picture')
    # guests keep everything on the device, so they are not asked to send anything
    t.guest(); unknown('Typhoon pull-up'); assert not t.p.get_by_text('Request a video').count(), 'guests must not be offered the upload'
    t.click('Add skill'); expect(t.p.locator('ol.tree')).to_be_visible(); assert not t.fake.requests
    t.p.evaluate('localStorage.clear()'); t.signin(); t.see('Hi, Jordan')
    # switched off: just the name is saved and nothing is sent
    unknown('Typhoon pull-up'); t.see('Request a video'); t.click('Add skill'); expect(t.p.locator('ol.tree')).to_be_visible(); t.p.wait_for_timeout(400); assert not t.fake.requests, 'nothing to send'
    ask = lambda: t.p.get_by_role('switch', name='Request a video').click()
    # switched on with no link or picture: the name alone is a request
    unknown('Blizzard press'); ask(); t.click('Add skill'); t.see('Request sent.'); r = t.fake.requests; assert len(r) == 1 and r[0]['link'] is None and r[0]['image'] is None, r
    t.fake.requests.clear()
    # a link that is not a YouTube video is refused before anything is saved
    unknown('Cyclone dip'); ask(); t.fill('YouTube link', 'https://example.com/video'); t.click('Add skill'); t.see('That isn’t a YouTube video link')
    t.fill('YouTube link', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s')
    t.p.locator('.filebtn input').set_input_files({'name': 'move.png', 'mimeType': 'image/png', 'buffer': buf.getvalue()}); t.see('Screenshot added')
    t.click('Add skill'); t.see('Request sent.'); expect(t.p.locator('ol.tree')).to_be_visible()
    r = t.fake.requests; assert len(r) == 1 and r[0]['name'] == 'Cyclone dip' and r[0]['link'] == 'https://youtu.be/dQw4w9WgXcQ', r
    assert r[0]['image'].startswith('data:image/jpeg;base64,') and len(r[0]['image']) <= 190000 and set(r[0]) == {'name', 'kind', 'link', 'image'}, 'small JPEG, and nothing else is sent'
    # a screenshot alone is enough, and a file that is not a picture is turned away
    unknown('Monsoon lever'); ask(); t.p.locator('.filebtn input').set_input_files({'name': 'notes.txt', 'mimeType': 'text/plain', 'buffer': b'hello'}); t.see('We couldn’t read that file')
    t.p.locator('.filebtn input').set_input_files({'name': 'move.png', 'mimeType': 'image/png', 'buffer': buf.getvalue()}); t.see('Screenshot added'); t.click('Remove'); t.see('Add a screenshot')
    t.p.locator('.filebtn input').set_input_files({'name': 'move.png', 'mimeType': 'image/png', 'buffer': buf.getvalue()}); t.click('Add skill'); t.see('Request sent.')
    assert len(t.fake.requests) == 2 and t.fake.requests[1]['link'] is None
    # when sending fails the skill is still saved and the person is told
    t.fake.error500 = True; unknown('Tornado press'); ask(); t.fill('YouTube link', 'https://youtu.be/dQw4w9WgXcQ'); t.click('Add skill'); t.see('Your skill is saved, but we couldn’t send your request'); expect(t.p.locator('ol.tree')).to_be_visible()

@test('figures: the fingertip-assisted one-arm elbow lever has its own moving figure')
def _(t):
    t.guest(); t.open('/skills/oael'); t.p.locator('.node > button').nth(2).click(); t.see('Fingertip-assisted one-arm elbow lever')
    expect(t.p.locator('.sheet .demo[data-state=on]')).to_be_visible(timeout=60000); t.gone('No video yet.'); t.see('touches the floor with its fingertips')

@test('workout: the line under the progress bar names the exercise after this one; terms page has no empty heading')
def _(t):
    t.guest(); t.click('Start workout'); t.see('Done set')
    line = t.p.get_by_label('The exercise after this one'); expect(line).to_contain_text('After this'); expect(line).to_contain_text('Scapular pull-ups')
    t.click('Done set'); t.see('Up next: Assisted pull-ups, set 2 of 3'); expect(line).to_contain_text('Scapular pull-ups')
    t.open('/terms'); t.see('Copyright complaints')
    empty = t.p.evaluate("[...document.querySelectorAll('main.legal h2')].filter(h => !h.nextElementSibling || h.nextElementSibling.tagName === 'H2').map(h => h.textContent)")
    assert empty == [], empty
    t.open('/licenses'); t.see('Free Exercise DB')

def _account(t, **more):
    """Signs in as an account whose saved data has `more` on top of a finished setup."""
    t.fake.rows['u-jordan'] = {'updatedAt': 1, 'setupDone': True, 'profile': {'name': 'Jordan', 'weightKg': 75, 'heightCm': 180}, 'calDays': [1, 3, 5], 'cardioDays': [], 'skillOrder': ['pullup'], 'logs': [], 'bw': [], 'running': {'runs': []}, 'skills': {}, 'sessions': {}, 'rx': {}, 'settings': {}, **more}
    t.signin(setup_done=False); t.see('Hi, Jordan')
_gym = lambda i, date: {'id': f'w{i}', 'date': date, 'title': 'Push day', 'entries': [{'id': 'e1', 'name': 'Barbell bench press', 'sets': [{'reps': 8, 'kg': 60}, {'reps': 8, 'kg': 60}]}]}

@test('home: a gym session shows on its day, in the week strip, the day sheet and the history')
def _(t):
    _account(t, weights=[_gym(1, '2026-12-27')])  # Sunday, with nothing planned
    t.see('Done for today'); day = t.p.get_by_role('button', name='Sunday 27: done'); expect(day).to_be_visible(); day.click()
    expect(t.sheet()).to_contain_text('Push day'); expect(t.sheet()).to_contain_text('1 lift · 2 sets'); expect(t.sheet()).not_to_contain_text('nothing logged')
    starts = t.sheet().get_by_role('button', name=re.compile('^Start ')).all_inner_texts(); assert len(starts) == len(set(starts)) == 3, starts  # each training day has its own session
    t.sheet().get_by_role('button', name='Delete this gym session').click(); t.see('Gym session deleted.'); expect(t.sheet()).to_contain_text('Nothing planned and nothing logged')
    t.click('Undo'); expect(t.sheet()).to_contain_text('Push day'); t.close_sheet()
    t.p.get_by_role('button', name=re.compile('week streak')).click(); expect(t.sheet()).to_contain_text('Push day'); expect(t.sheet()).to_contain_text('Barbell bench press'); expect(t.sheet()).not_to_contain_text('Nothing logged.')

@test('plan: an older account opens to a fuller day, with the goal first', nets=('fast',))
def _(t):
    old = {'P1d1': {'n': 'Pull-up', 'plan': True, 'items': [{'exId': 'dead_hang', 'rest': 45}]}}
    _account(t, calDays=[0, 1, 2, 3, 4, 5, 6], sessions=old, planSig='pullup:0@0123456#2', planGen=1)
    t.see('4 exercises · about 15 min'); rows = t.p.get_by_label('Today’s exercises').locator('li'); expect(rows).to_have_count(4); expect(rows.first).to_contain_text('Dead hang')
    t.click('Start workout'); t.see('Set 1 of 3'); expect(t.p.locator('.setcard h1')).to_have_text('Dead hang')

@test('weight: never given, so it is not set, and it is asked for where a number needs it')
def _(t):
    _account(t, profile={'name': 'Jordan', 'weightKg': 70}, running={'runs': [{'id': 'r1', 'date': '2026-12-20', 'km': 5, 'sec': 1500, 'act': 'run'}, {'id': 'r2', 'date': '2026-12-22', 'km': 5, 'sec': 1500, 'act': 'run'}]})
    t.p.get_by_role('link', name='Profile').click(); row = t.p.get_by_role('button', name=re.compile('^About you')); expect(row).to_contain_text('Not set'); expect(row).not_to_contain_text('70')
    row.click(); t.fill('Name', 'Jo'); t.click('Save', True); t.see('Jo ·'); expect(row).to_contain_text('Not set')  # other details can change without it
    t.p.goto(BASE + '#/skills/oapullup'); t.p.get_by_role('button', name=re.compile(r'^Weighted pull-ups \(\+25% BW\)')).click(); t.see('needed for this target'); t.close_sheet()
    t.section('Cardio'); expect(t.p.locator('main')).not_to_contain_text('kcal'); t.p.get_by_role('radio', name='Calories').click(); t.see('needed for calories'); assert not t.overflow()
    t.click('Log a past session'); expect(t.sheet().get_by_label(re.compile('^Your body weight'))).to_be_visible(); expect(t.sheet()).not_to_contain_text('Calories burned')
    box = t.sheet().get_by_label(re.compile('^Your body weight')); box.fill('5'); t.sheet().get_by_role('button', name='Save weight').click(); t.see('between 30 and 250'); box.fill('80'); box.press('Enter'); t.see('Calories burned'); t.close_sheet(); t.see('kcal')
    t.p.get_by_role('link', name='Profile').click(); expect(row).to_contain_text('80 kg')

@test('lists: years of cardio and gym history are shown 30 at a time')
def _(t):
    import datetime as dt
    days = [(dt.date(2026, 12, 27) - dt.timedelta(i)).isoformat() for i in range(75)]
    _account(t, weights=[_gym(i, d) for i, d in enumerate(days)], running={'runs': [{'id': f'r{i}', 'date': d, 'km': 5, 'sec': 1500, 'act': 'run'} for i, d in enumerate(days)]})
    for tab in ('Cardio', 'Weights'):
        t.section(tab); rows = t.p.locator('h2:has-text("History") + ul.list > li'); expect(rows).to_have_count(30)
        expect(rows.first).to_contain_text('Dec 27'); t.click('Show 30 more'); expect(rows).to_have_count(60); t.click('Show 15 more'); expect(rows).to_have_count(75)
        expect(t.b('Show', False).filter(has_text='more')).to_have_count(0); assert not t.overflow()
    # a chart of 75 sessions draws the latest 60 and says so
    t.section('Cardio'); expect(t.p.locator('.chart .dot')).to_have_count(60); expect(t.p.locator('.chart figcaption')).to_contain_text('75 sessions'); expect(t.p.locator('.chart figcaption')).to_contain_text('latest 60')

@test('cardio: with running switched off the page does not ask for running goals')
def _(t):
    _account(t, runOn=False); t.section('Cardio'); t.see('Start a live session'); t.gone('Set a running goal to see your progress toward it here.')
    t.p.get_by_role('link', name='Profile').click(); t.see('Running off'); t.p.get_by_text('Goals', exact=True).click(); t.p.get_by_role('switch', name='Add running').click(); t.sheet().get_by_role('button', name='Save', exact=True).click(); expect(t.sheet()).to_have_count(0)
    t.section('Cardio'); t.see('Set a running goal to see your progress toward it here.')

@test('admin: tab and charts for the admin only')
def _(t):
    t.signin('admin@test.dev'); t.see('Hi, Jordan'); t.p.get_by_role('link', name='Admin').click(); t.see('Total accounts'); t.see('2 waiting')
    row = lambda n: t.p.locator('.request').filter(has_text=n); expect(row('Typhoon pull-up').get_by_role('link', name='Watch the video')).to_have_attribute('href', 'https://youtu.be/dQw4w9WgXcQ')
    row('Typhoon pull-up').get_by_role('button', name='Built').click(); t.see('1 waiting'); row('Blizzard press').get_by_role('button', name='Decline').click(); t.see('Nothing waiting'); assert t.fake.decided == [('m1', 'built'), ('m2', 'declined')], t.fake.decided
    expect(t.p.locator('.plot')).to_have_count(5); expect(t.p.locator('.ring')).to_have_count(1)
    for r, n in [('12 weeks', 12), ('12 months', 12), ('30 days', 30)]:
        t.p.get_by_role('radio', name=r).click(); expect(t.p.locator('.plot').nth(3).locator('.hit')).to_have_count(n)
    t.p.locator('.plot').nth(3).locator('.hit').nth(20).hover(); expect(t.p.locator('.plot-tip')).to_contain_text('Cardio')
    t.p.get_by_text('See the numbers').first.click(); expect(t.p.locator('.chartcard table').first).to_be_visible(); assert not t.overflow()

@test('admin: nobody else sees the tab or the numbers')
def _(t):
    t.signin(); t.see('Hi, Jordan'); t.p.wait_for_timeout(500); expect(t.p.get_by_role('link', name='Admin')).to_have_count(0)
    t.open('/admin'); t.see('only for the admin account'); expect(t.p.locator('.plot')).to_have_count(0)

@test('admin: gym sessions count as workouts once the server sends them, and the page fits a small phone')
def _(t):
    t.signin('admin@test.dev'); t.see('Hi, Jordan'); t.p.get_by_role('link', name='Admin').click(); t.see('Workouts logged')
    card = t.p.locator('.chartcard').filter(has_text='Workouts logged'); expect(card.locator('.key li')).to_have_text(['Bodyweight', 'Cardio'])
    before = card.locator('.bignum').inner_text()
    # after supabase/013 the server also returns the gym sessions from the Weights tab
    t.fake.stats = {**STATS, 'gymLogsAll': 40, 'daily': {**_d, 'gym': {'2026-12-26': 25, '2026-12-27': 15}}}
    t.p.get_by_role('link', name='Home').click(); t.p.get_by_role('link', name='Admin').click(); t.see('Workouts logged')
    expect(card.locator('.key li')).to_have_text(['Bodyweight', 'Gym', 'Cardio']); num = lambda x: int(x.replace(',', ''))
    assert num(card.locator('.bignum').inner_text()) == num(before) + 40, (before, card.locator('.bignum').inner_text())
    expect(card.locator('p.small').first).to_contain_text(f"{STATS['calLogsAll'] + STATS['cardioLogsAll'] + 40:,} all time")
    # totals only: nothing on the page or in what the server was asked for names a person
    assert '@' not in t.p.locator('main.admin').inner_text(), 'an email address is on the admin page'
    for w in (320, 390, 1280):
        t.p.set_viewport_size({'width': w, 'height': 800}); t.p.wait_for_timeout(200); assert not t.overflow(), f'sideways scroll at {w}px'

@test('admin: a brand new app with no activity still draws, and a failed load can be retried')
def _(t):
    t.fake.stats = {**STATS, 'users': 2, 'newUsers7d': 1, 'activeUsers7d': 2, 'calLogsAll': 0, 'cardioLogsAll': 0, 'goalsReached': 0, 'daily': {'newUsers': {'2026-12-15': 1, '2026-12-22': 1}}}
    t.signin('admin@test.dev'); t.see('Hi, Jordan'); expect(t.p.get_by_role('link', name='Admin')).to_be_visible(); t.fake.error500 = True
    t.p.get_by_role('link', name='Admin').click(); t.see('load the charts'); t.fake.error500 = False; t.click('Try again'); t.see('No workouts logged in this time'); t.see('accounts signed in or saved something'); assert not t.overflow()

@test('guest count: one random id, nothing logged, and it can be turned off')
def _(t):
    t.guest(); t.p.wait_for_timeout(600); assert len(t.fake.guests) == 1, t.fake.guests
    t.p.reload(); t.see('Start workout'); t.p.wait_for_timeout(600)
    assert [c for c in t.fake.calls if c[1].endswith('guest_ping')] == [('POST', '/rest/v1/rpc/guest_ping')], t.fake.calls
    t.p.get_by_role('link', name='Profile').click(); t.p.get_by_text('Count this device').click(); t.p.wait_for_timeout(600); assert not t.fake.guests

@test('guest count: earlier guests agree to the Terms once, and a browser that says no is left out')
def _(t):
    t.p.add_init_script("if (!localStorage.getItem('calicoach-prefs-v1')) localStorage.setItem('calicoach-prefs-v1', JSON.stringify({guest: true, told: true}))")
    t.open(); t.see('to keep looking around as a guest'); t.p.wait_for_timeout(600); assert not t.fake.guests
    t.as_guest(); t.see('Start workout'); t.p.wait_for_timeout(600); assert len(t.fake.guests) == 1
    t.p.add_init_script("Object.defineProperty(navigator, 'globalPrivacyControl', {value: true})")
    t.p.reload(); t.see('Start workout'); t.p.wait_for_timeout(600); assert not t.fake.guests

@test('account: a workout in progress survives a reload')
def _(t):
    t.signin(); t.see('Hi, Jordan'); t.click('Train anyway'); t.sheet().get_by_role('button', name=re.compile('^Start ')).first.click(); t.click('Done set'); t.p.reload(); t.see('Rest')

@test('terms: a guest ticks the box first, and no age is asked for or kept')
def _(t):
    t.open(); box = t.p.locator('.auth-guest .check input'); expect(box).not_to_be_checked(); t.see('We count guest devices')
    t.see('Every built-in exercise on a moving 3D figure, with the muscles it works. Completely free, nothing to install.')
    t.click('Try as a guest'); t.see('Tick the box to look around as a guest.'); assert not t.p.get_by_text('Start workout').count(); t.p.evaluate("location.hash = '/weights'"); t.see('Try as a guest')
    expect(t.p.locator('.auth-guest .check')).to_contain_text('my parent or guardian agrees to the Terms for me'); t.p.evaluate("location.hash = '/'")
    t.as_guest(); t.see('Start workout'); prefs = t.p.evaluate("JSON.parse(localStorage['calicoach-prefs-v1'])"); assert set(prefs) == {'guest', 'terms'}, prefs
    t.p.reload(); t.see('Start workout')

@test('guest: nothing is saved, and an account never takes guest data')
def _(t):
    t.guest(); t.see('Data only saves once you create an account'); t.p.get_by_role('link', name='Progress').click(); t.click('Add weigh-in'); t.fill('Body weight (kg)', '70'); t.click('Save weigh-in')
    t.click('Start workout') if t.b('Start workout').count() else None
    assert not t.p.evaluate("Object.keys(localStorage).filter(k => /calicoach-(guest|active|live|user)/.test(k))"), 'guest data was written'
    t.p.reload(); t.p.get_by_role('link', name='Progress').click(); expect(t.p.get_by_role('button', name=re.compile('Delete the weigh-in'))).to_have_count(0)
    t.open('/'); t.click('Create account'); t.see('Create your account')

@test('legal: pages open without signing in, from sign-in and from Profile', nets=('fast', 'slow'))
def _(t):
    t.open()
    for name, title in [('Privacy', 'Privacy policy'), ('Health data', 'Consumer health data'), ('Terms', 'Terms of use'), ('Licenses', 'Open-source licenses')]:
        t.p.locator('.legal-links').get_by_role('link', name=name, exact=True).click(); expect(t.p.get_by_role('heading', name=title)).to_be_visible()
        assert not t.overflow(), name + ' scrolls sideways'
        t.click('Back'); t.see('Master your')
    t.as_guest(); t.p.get_by_role('link', name='Profile').click(); t.p.locator('.legal-links').get_by_role('link', name='Privacy').click(); t.see('Who else handles it')
    assert 'SIL OPEN FONT LICENSE' in t.p.evaluate("fetch('./third-party-licenses.txt').then(r => r.text())")

@test('security: a crafted link cannot sign you in to a stranger’s account')
def _(t):
    link = f'access_token={jwt("u-attacker")}&refresh_token=r&expires_in=3600&type='
    t.open(link + 'magiclink'); t.see('Your email is confirmed'); assert t.p.evaluate("localStorage.getItem('calicoach-session-v1')") is None
    t.p.goto('about:blank'); t.open(link + 'recovery'); t.see('Choose a new password'); t.see('For the account')
    t.p.reload(); t.see('Choose a new password')
    t.p.locator('input[type=password]').fill('12345678'); t.click('Save password'); t.see('too easy to guess')
    t.click('Cancel'); t.see('Master your')
    t.signin(); t.see('Hi, Jordan'); before = t.p.evaluate("localStorage.getItem('calicoach-session-v1')")
    t.p.goto('about:blank'); t.open(link + 'signup'); t.see('Hi, Jordan'); assert t.p.evaluate("localStorage.getItem('calicoach-session-v1')") == before, 'session was replaced'

@test('security: scripts in names, notes and imports never run')
def _(t):
    x = '<img src=x onerror="window.pwned=1"><script>window.pwned=1</script>'
    t.guest(); t.p.get_by_role('link', name='Profile').click()
    save = {'profile': {'name': x, 'weightKg': 70}, 'bw': [{'date': '2026-12-20', 'kg': 70}], 'logs': [{'id': 'a', 'date': '2026-12-20', 'title': x, 'kind': x, 'entries': [{'exId': x, 'sets': [{'done': True, 'reps': 5}]}]}],
        'running': {'runs': [{'id': 'r', 'date': '2026-12-20', 'km': 3, 'sec': 900, 'act': x, 'note': x}]}, 'customSkills': [{'id': 'evil', 'n': x, 'levels': [{'n': x, 'note': x}]}], 'skillOrder': ['evil', '__proto__', 'constructor'], 'skills': {'evil': {}}}
    t.p.locator('input[type=file]').set_input_files({'name': 'x.json', 'mimeType': 'application/json', 'buffer': json.dumps(save).encode()}); t.see('Data imported.')
    for tab in ['Home', 'Skills', 'Cardio', 'Progress', 'Profile']: t.section(tab); t.p.wait_for_timeout(250); expect(t.p.locator('main')).to_be_visible(); assert not t.overflow(), tab + ' scrolls sideways'
    t.open('/skills/evil'); expect(t.p.locator('ol.tree')).to_be_visible()
    assert t.p.evaluate('window.pwned') is None, 'injected script ran'

@test('security: the page blocks outside code and connections')
def _(t):
    t.open()
    assert t.p.evaluate("fetch('https://example.com/').then(() => 'sent', () => 'blocked')") == 'blocked'
    t.p.evaluate("(() => { const s = document.createElement('script'); s.textContent = 'window.pwned = 1'; document.body.append(s); })()")
    assert t.p.evaluate('window.pwned') is None
    assert any('Content Security Policy' in e for e in t.errors); t.errors.clear()

@test('security: malformed links do not crash the app')
def _(t):
    t.guest()
    for h in ['/skills/%', '/skills/%E0%A4%A', '/skills/__proto__', '/skills/constructor', '/nope', '/skills/' + 'a' * 5000, '//', '/privacy/../x']:
        t.p.goto('about:blank'); t.open(h); expect(t.p.locator('#root main').first).to_be_visible(); assert not t.p.get_by_text('This screen hit a problem').count(), h
    t.errors[:] = [e for e in t.errors if 'about:blank' not in e]

@test('data: a full device warns instead of losing changes silently')
def _(t):
    t.signin(); t.see('Hi, Jordan'); expect(t.p.locator('.pill').first).to_contain_text('Saved'); t.p.evaluate("(() => { localStorage.removeItem('calicoach-synced-u-jordan'); let s = 'x'.repeat(1 << 20); for (let i = 0; s.length; i++) { try { localStorage.setItem('fill' + i, s); } catch { s = s.slice(0, s.length >> 1); } } })()")
    t.p.get_by_role('link', name='Progress').click(); t.click('Add weigh-in'); t.fill('Body weight (kg)', '70'); t.click('Save weigh-in'); t.see('out of storage')

@test('data: ten years of training loads, and an oversized save is not sent')
def _(t):
    t.signin(); t.see('Hi, Jordan'); base = dict(t.fake.rows['u-jordan'])
    d0 = datetime.date(2017, 1, 1); sets = [{'done': True, 'reps': 5, 'sec': 30}] * 3
    logs = [{'id': f'l{i}', 'date': str(d0 + datetime.timedelta(i)), 'kind': 'A', 'title': 'Session', 'durSec': 700, 'entries': [{'exId': e, 'sets': sets} for e in ('dead_hang', 'strict_pullup', 'hollow_hold')]} for i in range(3600)]
    t.fake.rows['u-jordan'] = {**base, 'updatedAt': 99, 'logs': logs}; t.p.reload(); t.see('Hi, Jordan')
    t0 = time.time()
    for tab in ['Skills', 'Cardio', 'Progress', 'Profile']: t.section(tab); expect(t.p.locator('h1')).to_be_visible(); t.p.wait_for_timeout(50)
    assert time.time() - t0 < 8, 'too slow with ten years of data'
    sends = lambda: len([c for c in t.fake.calls if c[0] in ('POST', 'PATCH') and c[1] == '/rest/v1/user_state']); puts = sends()
    t.p.locator('input[type=file]').set_input_files({'name': 'big.json', 'mimeType': 'application/json', 'buffer': json.dumps({**base, 'logs': [{**l, 'title': 'x' * 200} for l in logs]}).encode()})
    t.see('too large to sync'); assert sends() == puts

@test('sync: two devices, one of them offline, each log a workout, and a delete meets an edit')
def _(t):
    t.fake.said['u-jordan'] = {('heavy', '1')}  # agreed to earlier, so neither device asks
    t.signin(); t.see('Hi, Jordan'); saved = lambda p: expect(p.locator('.pill').first).to_contain_text('Saved', timeout=20000); saved(t.p)
    ctx = t.p.context.browser.new_context(viewport={'width': 390, 'height': 844}, service_workers='block'); ctx.route(API + '/**', t.fake.handle)
    two = ctx.new_page(); two.clock.set_system_time(FIXED); two.goto(BASE); two.get_by_label(re.compile('^Email')).fill('jordan@test.dev'); two.locator('input[type=password]').fill('password123'); two.get_by_role('button', name='Sign in', exact=True).last.click(); expect(two.get_by_text('Hi, Jordan')).to_be_visible(); saved(two)
    def gym(p, title):
        p.evaluate("location.hash = '/weights'"); p.get_by_role('button', name='Start an empty session').click(); p.get_by_label('Find an exercise').fill('barbell bench press'); p.locator('.liftpick').first.click()
        p.get_by_label('Session name').fill(title); p.get_by_label('Barbell bench press set 1 reps').fill('5'); p.get_by_role('button', name='Finish and save').click(); expect(p.get_by_text('Session saved').first).to_be_visible()
    ctx.set_offline(True); gym(two, 'Offline one'); gym(t.p, 'Online one'); saved(t.p)
    ctx.set_offline(False); expect(two.get_by_text('They were put together').first).to_be_visible(timeout=20000); saved(two); assert sorted(w['title'] for w in t.fake.rows['u-jordan']['weights']) == ['Offline one', 'Online one']
    t.p.reload(); saved(t.p)
    for p in (t.p, two): p.evaluate("location.hash = '/weights'"); expect(p.get_by_text('Offline one').first).to_be_visible(); expect(p.get_by_text('Online one').first).to_be_visible()
    # deleted here while the other device, offline, logs something else: it does not come back
    ctx.set_offline(True); t.p.evaluate("location.hash = '/'"); t.p.locator('nav.week button.today').click(); t.sheet().get_by_role('button', name='Delete this gym session').first.click(); t.see('Gym session deleted.'); t.close_sheet(); t.p.wait_for_timeout(1500); saved(t.p)
    left = [w['title'] for w in t.fake.rows['u-jordan']['weights']]; assert len(left) == 1, left
    gym(two, 'Third one'); ctx.set_offline(False); two.wait_for_timeout(2500); saved(two); assert sorted(w['title'] for w in t.fake.rows['u-jordan']['weights']) == sorted(left + ['Third one']); ctx.close()

@test('privacy: a live session and an unfinished gym session never reach the next person on the device')
def _(t):
    keys = lambda: t.p.evaluate("Object.keys(localStorage).filter(k => /live|wdraft|legacy|u-jordan/.test(k))")
    t.signin(); t.see('Hi, Jordan'); expect(t.p.locator('.pill').first).to_contain_text('Saved', timeout=20000)
    t.p.evaluate("localStorage.setItem('calicoach-legacy-backup', JSON.stringify({ logs: [] }))")
    # a gym session that was only opened, with nothing ticked or typed, is not unsaved work and goes on sign-out
    t.section('Weights'); t.click('Chest & Back'); t.agree(); expect(t.p.locator('.liftcard').first).to_be_visible(); t.close_sheet()
    t.section('Cardio'); t.p.get_by_role('button', name='Set up a live run').click(); t.click('Start', True); t.see('Session in progress'); t.close_sheet(); t.see('In progress')
    assert t.p.evaluate("JSON.parse(localStorage.getItem('calicoach-live-v1')).who") == 'u-jordan'
    t.p.get_by_role('link', name='Profile').click(); t.click('Sign out'); t.see('Master your'); t.p.wait_for_timeout(500); assert keys() == [], keys()
    # someone else signs in on the same device: no session in progress, and nothing of the first account
    t.fill('Email', 'admin@test.dev'); t.p.locator('input[type=password]').fill('password123'); t.b('Sign in', True).last.click(); t.see('Hi, Jordan')
    t.section('Cardio'); t.see('Start a live session'); t.gone('In progress')
    # an unfinished gym session counts as unsaved on sign-out, and goes with the account when it is deleted
    t.section('Weights'); t.click('Chest & Back'); t.agree(); expect(t.p.locator('.liftcard').first).to_be_visible(); t.close_sheet()
    assert any('wdraft-u-admin' in k for k in t.p.evaluate('Object.keys(localStorage)'))
    t.p.get_by_role('link', name='Profile').click(); t.click('Delete account'); t.fill('Type DELETE to confirm', 'DELETE'); t.click('Delete my account'); t.see('Master your'); t.p.wait_for_timeout(500)
    left = t.p.evaluate("Object.keys(localStorage).filter(k => /live|wdraft|legacy|u-admin|u-jordan/.test(k))"); assert left == [], left

@test('privacy: signing out removes the account’s data from the device')
def _(t):
    t.signin(); t.see('Hi, Jordan'); expect(t.p.locator('.pill').first).to_contain_text('Saved', timeout=20000)
    t.p.get_by_role('link', name='Progress').click(); t.click('Add weigh-in'); t.fill('Body weight (kg)', '77'); t.click('Save weigh-in')
    t.p.get_by_role('link', name='Profile').click(); expect(t.p.locator('.pill').first).to_contain_text('Saved', timeout=20000); t.click('Sign out'); t.see('Master your'); t.p.wait_for_timeout(500)
    left = t.p.evaluate("Object.keys(localStorage).filter(k => k.includes('u-jordan') || k.includes('session'))"); assert not left, f'left behind: {left}'
    assert t.fake.rows['u-jordan']['bw'][-1]['kg'] == 77
    t.fill('Email', 'jordan@test.dev'); t.p.locator('input[type=password]').fill('password123'); t.b('Sign in', True).last.click(); t.see('Hi, Jordan'); t.p.get_by_role('link', name='Progress').click(); t.see('77 kg')

@test('load: 100 people create accounts through the app at once')
def _(t):
    t.open(); t.fake.delay = 0
    pages = []
    N = int(os.environ.get('LOAD', 100))  # lower this on a small machine
    for i in range(N):
        # each person is a separate browser profile sharing one server
        ctx = t.p.context.browser.new_context(viewport={'width': 390, 'height': 844}, service_workers='block'); ctx.route(API + '/**', t.fake.handle)
        p = ctx.new_page(); p.goto(BASE); p.get_by_role('button', name='Create account').click()
        p.get_by_label(re.compile('^Email')).fill(f'person{i}@approved.dev'); p.locator('input[type=password]').fill(f'copper-lamp-{i}')
        for box in p.locator('.agree input').all(): box.check()
        pages.append((ctx, p))
    for _, p in pages: p.evaluate("document.querySelector('form').requestSubmit()")
    for _, p in pages: expect(p.get_by_text('Step 1 of 5')).to_be_visible(timeout=60000)
    ids = {p.evaluate("JSON.parse(atob(JSON.parse(localStorage['calicoach-session-v1']).access_token.split('.')[1])).sub") for _, p in pages}
    for i, (_, p) in enumerate(pages):
        p.get_by_label(re.compile('^Name')).fill(f'Person {i}'); p.get_by_label(re.compile('^Body weight')).fill(str(50 + i)); p.get_by_role('button', name='Next', exact=True).click()
    deadline = time.time() + 60
    while time.time() < deadline and sum(1 for k in ids if k in t.fake.rows) < N: pages[0][1].wait_for_timeout(300)
    names = {t.fake.rows[k]['profile']['name'] for k in ids if k in t.fake.rows}
    for ctx, _ in pages: ctx.close()
    assert len(ids) == N and len(names) == N, f'{len(ids)} accounts, {len(names)} distinct saves'

# ---------- Offline app shell ----------
@test('workout: starting another one asks first, and can keep, save or drop the one in progress')
def _(t):
    t.guest(); t.click('Start workout'); t.click('Done set'); t.see('Rest'); t.p.goto(BASE + '#/skills/pullup')
    title = lambda: t.p.evaluate("document.querySelector('.runner-top b').textContent")
    t.click('Log it now'); t.see('You have a workout in progress'); t.click('Carry on with it'); expect(t.sheet()).to_have_count(0)
    was = title(); assert t.p.locator('[role=progressbar][aria-label^="Sets done: 1 of"]').count() == 1, 'the set was lost'
    t.p.goto(BASE + '#/skills/pullup'); t.click('Log it now'); t.click('Save it and start the new one'); expect(t.sheet()).to_have_count(0)
    assert title() != was; assert t.p.locator('[role=progressbar][aria-label^="Sets done: 0 of"]').count() == 1
    t.p.goto(BASE + '#/'); expect(t.p.locator('.score.done b')).to_have_text('1')  # the first one was saved
    # nothing done yet: nothing to lose, so nothing is asked
    t.p.goto(BASE + '#/skills/handstand'); t.click('Log it now'); expect(t.p.locator('.runner-top')).to_be_visible(); expect(t.sheet()).to_have_count(0)
    t.click('Done set'); t.p.goto(BASE + '#/skills/pullup'); t.click('Log it now'); t.click('Throw it away'); expect(t.sheet()).to_have_count(0)
    t.p.goto(BASE + '#/'); expect(t.p.locator('.score.done b')).to_have_text('1')

@test('workout: a hold has a stopwatch that fills in the seconds, and a one-sided move names left and right')
def _(t):
    t.guest()
    def one(q, name):
        t.p.goto(BASE + '#/build'); t.click('Add exercises'); t.p.get_by_label('Search exercises').fill(q)
        t.sheet().get_by_role('button', name=re.compile('^' + name + r'\s*Tap to add')).click(); t.sheet().get_by_role('button', name=re.compile('^Done')).click(); t.click('Save and start now')
    one('side plank', 'Side plank'); t.see('Left side, then right side')
    before = t.p.get_by_label('Seconds held', exact=True).input_value()
    # On a slow machine the click on Stop itself can land seconds late, so the time is measured between the two clicks as the page got them.
    t.p.evaluate("() => { window.__at = []; addEventListener('click', () => __at.push(performance.now()), true); }")
    t.click('Start timer'); t.p.wait_for_timeout(3300); t.click('Stop'); at = t.p.evaluate('__at'); real = (at[1] - at[0]) / 1000
    got = t.p.get_by_label('Seconds held', exact=True).input_value(); assert got != before and real >= 3 and real - 1.3 <= int(got) <= real + 0.3, (before, got, real)
    t.click('Exit'); one('pistol squat', 'Pistol squats?'); t.see('Left leg, then right leg'); expect(t.b('Start timer')).to_have_count(0)

@test('display: the sign-in headline never splits a word, at any width')
def _(t):
    for w in [320, 390, 768, 1024, 1440]:
        t.p.set_viewport_size({'width': w, 'height': 900}); t.open(); t.see('Master your'); t.p.evaluate('document.fonts.ready')
        split = t.p.evaluate("""() => { const out = [], h = document.querySelector('.auth-brand h1'), walk = document.createTreeWalker(h, 4);
          for (let n; (n = walk.nextNode());) for (const m of n.data.matchAll(/\\S+/g)) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); if (new Set([...r.getClientRects()].map(x => Math.round(x.top))).size > 1) out.push(m[0]); }
          return out; }""")
        assert split == [], (w, split); assert not t.overflow(), w

@test('display: one of a thing is singular, the logo is quiet, and lists of facts are valid')
def _(t):
    one = {'M1': {'n': 'Tiny', 'mine': True, 'items': [{'exId': 'pushup', 'sets': 1}]}}
    _account(t, calDays=[], sessions=one, myDays={'0': 'M1'}, logs=[{'id': 'a', 'date': '2026-12-27', 'partial': True, 'title': 'x', 'kind': 'x', 'entries': [{'exId': 'pushup', 'sets': [{'done': True, 'reps': 1}]}]}])
    t.see('1 exercise ·'); t.see('of 1 session'); body = t.p.locator('body'); expect(body).not_to_contain_text(re.compile(r'(?<![\d.])1 (exercises|sessions|sets|reps|workouts)\b'))
    expect(t.p.locator('.brand svg.logo')).to_have_attribute('aria-hidden', 'true'); assert t.p.locator('.brand svg.logo').get_attribute('role') is None
    t.p.get_by_role('link', name='Progress').click(); t.see('Sessions this month')
    bad = t.p.evaluate("""() => [...document.querySelectorAll('dl')].flatMap(d => [...d.children].flatMap(c => c.tagName === 'DIV' ? [...c.children] : [c])).filter(e => !['DT', 'DD'].includes(e.tagName)).map(e => e.outerHTML.slice(0, 80))""")
    assert bad == [], bad; t.p.get_by_role('button', name='See your history').click(); expect(t.sheet()).to_contain_text('Push-ups: 1 rep')

@test('workout: a set of 0 or a part of a rep is not counted, and the message is under the field')
def _(t):
    t.guest(); t.click('Start workout'); box = t.p.locator('.stepper input').first; box.fill('0'); t.click('Done set')
    err = t.p.locator('.stepper .err'); expect(err).to_have_count(1); expect(err).to_contain_text('between 1 and 500'); expect(box).to_have_attribute('aria-invalid', 'true')
    box.fill('3.7'); t.click('Done set'); expect(err).to_have_text('Reps must be a whole number.')
    box.fill('2'); less = t.p.get_by_role('button', name='Less reps done'); less.click(); less.click(); expect(box).to_have_value('1'); t.click('Done set'); t.see('Rest')

@test('weights: something that is not a number is pointed out, not dropped')
def _(t):
    t.guest(); t.p.goto(BASE + '#/weights'); t.click('Start an empty session'); t.p.get_by_label('Find an exercise').fill('barbell bench press')
    t.p.locator('.liftpick').first.click(); t.agree(); t.fill('Barbell bench press set 1 reps', '8'); t.fill('Barbell bench press set 1 weight', '60'); t.fill('Barbell bench press set 2 reps', 'eight')
    t.click('Finish and save'); box = t.p.get_by_label('Barbell bench press set 2 reps'); err = t.sheet().locator('.liftcard .err')
    expect(err).to_have_text('Enter a number for reps.'); expect(box).to_be_focused(); expect(box).to_have_attribute('aria-invalid', 'true')
    for typed, says in [('0', 'between 1 and 500'), ('3.7', 'whole number')]:
        box.fill(typed); expect(err).to_have_count(0); t.p.get_by_role('button', name=re.compile('Barbell bench press set 2 done')).click(); expect(err).to_contain_text(says)
    box.fill('8'); t.click('Finish and save'); t.see('Session saved: 1 lift, 2 sets')

@test('weights: the added lifts play their own figure')
def _(t):
    t.guest()
    for q, fig in [('arnold dumbbell press', 'w_arnold_dumbbell_press'), ('overhead squat', 'w_overhead_squat'), ('push press', 'w_push_press'), ('knee tuck jump', 'tuck_jump')]:
        t.p.goto(BASE + '#/weights/library'); t.p.get_by_label('Find an exercise').fill(q); t.p.locator('.liftpick').first.click()
        if fig == 'w_overhead_squat': t.agree()  # asked once, not again for the push press
        expect(t.p.locator(f'.demo[data-demo={fig}][data-state=on]')).to_be_visible(timeout=30000); t.close_sheet()

@test('skills: the workout calendar shows bodyweight days only')
def _(t):
    t.guest(); t.click('Start workout'); t.click('Done set'); t.click('Exit'); t.click('Save progress and exit'); t.click('Back to Home')
    t.p.goto(BASE + '#/skills'); t.click('Workout calendar'); t.see('1 training day'); expect(t.p.locator('.calday.trained')).to_have_count(1); expect(t.p.locator('.calkey')).to_have_count(0); assert not t.overflow()

@test('admin: a long queue of requests is loaded one page at a time')
def _(t):
    t.fake.waiting = [{'id': f'm{i}', 'name': f'Move {i}', 'kind': None, 'link': None, 'image': None, 'created_at': '2026-12-20T10:00:00Z'} for i in range(20)]; t.fake.queue = 57
    urls = []; t.p.on('request', lambda q: urls.append(q.url)); t.signin('admin@test.dev'); t.see('This week'); t.p.goto(BASE + '#/admin')
    t.see('57 waiting. The oldest 20 are shown'); assert any('admin_list_move_requests' in u and 'limit=20' in u for u in urls), urls

@test('profile: clear all data also drops an unfinished gym session')
def _(t):
    t.guest(); t.p.goto(BASE + '#/weights'); t.click('Start an empty session'); t.p.locator('.liftpick').first.click(); t.agree_if_asked(); t.p.locator('.setrow input').first.fill('5')
    t.p.keyboard.press('Escape'); t.see('Session in progress'); t.p.goto(BASE + '#/profile'); t.click('Clear all data'); t.click('Clear everything'); t.p.goto(BASE + '#/weights'); t.see('Quick start'); t.gone('Session in progress')

@test('sound: a ring that is long late is not played at the next tap')
def _(t):
    t.guest(); r = t.p.evaluate('''async () => { const h = window.flexiqHeard; return h ? h.length : -1; }'''); assert r >= 0
    t.p.evaluate('''() => { const R = AudioContext.prototype.resume; window.__let = null; Object.defineProperty(AudioContext.prototype, 'state', { get: () => 'suspended', configurable: true });
        AudioContext.prototype.resume = function () { return new Promise(ok => { window.__let = ok; }); }; }''')
    t.p.goto(BASE + '#/profile'); t.p.get_by_label('Volume').press('ArrowLeft'); t.p.wait_for_timeout(2300); t.p.evaluate('window.__let && window.__let()'); t.p.wait_for_timeout(200)
    assert t.p.evaluate('window.flexiqHeard.length') == r, 'a late ring was played'

HOSTILE = ['admin', 'admin mode', '/admin', "' OR 1=1 --", "'; drop table admins; --", '<img src=x onerror="window.pwned=1">', '"><svg onload=window.pwned=1>', 'javascript:window.pwned=1', '{{constructor.constructor("window.pwned=1")()}}', '${window.pwned=1}', '../../etc/passwd', '__proto__', 'constructor', '%00%0a', '(((((a+)+)+)+)+$', '\\', '*', '\u202eevil', 'A' * 20000]

@test('security: nothing typed into any search or text box opens the admin page, runs code or asks the server for more')
def _(t):
    t.signin(); t.see('Hi, Jordan'); t.p.wait_for_timeout(500); tried = 0; seen = []
    places = [('/skills', None), ('/skills', 'New skill'), ('/weights', 'Start an empty session'), ('/weights/library', None), ('/stretch', None), ('/stretch', 'New routine'), ('/build', None), ('/build', 'Add exercises'),
              ('/profile', 'About you'), ('/profile', 'Goals'), ('/progress', 'Add weigh-in'), ('/cardio', 'Log a past session'), ('/cardio', 'Set goals')]
    def go(route, opener):
        t.p.evaluate("location.hash='/coach'"); t.p.wait_for_timeout(150); t.p.evaluate(f"location.hash='{route}'"); t.p.wait_for_timeout(500)
        if opener: t.p.locator('button, summary').filter(has_text=opener).first.click(); t.p.wait_for_timeout(300)
    boxes = lambda: t.p.locator(':is(input, textarea):visible:not([type=file]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=date]):not([type=number]):not([type=password])')
    for route, opener in places:
        go(route, opener); before = len(t.fake.calls); n = boxes().count(); assert n, (route, opener, 'no text box found')
        for i in range(n):
            for h in HOSTILE:
                if boxes().count() <= i: go(route, opener)
                box = boxes().nth(i); box.fill(h); box.press('Enter'); tried += 1; t.p.wait_for_timeout(30)
                where = (route, opener, i, h[:40])
                assert t.p.evaluate('window.pwned') is None, where; assert t.p.get_by_role('link', name='Admin').count() == 0, where
                assert t.p.get_by_text('Total accounts').count() == 0, where; assert t.p.locator('#root > *').count() and t.p.get_by_text('This screen hit a problem').count() == 0, where
        seen.append((route, opener, n)); assert not [c for c in t.fake.calls[before:] if 'admin' in c[1] and not c[1].endswith('/admin_overview')], (route, t.fake.calls[before:])
    # what was typed may have been saved: every screen still opens after a reload
    t.p.reload(); t.p.wait_for_selector('nav.tabbar')
    for tab in ['Home', 'Skills', 'Weights', 'Cardio', 'Stretch', 'Progress', 'Profile']: t.section(tab); t.p.wait_for_timeout(200); assert t.p.get_by_text('This screen hit a problem').count() == 0, tab; assert not t.overflow(), tab + ' scrolls sideways'
    # whether an account is the admin is asked once, not on every screen (once more after the reload)
    n = len([c for c in t.fake.calls if c[1].endswith('/admin_overview')]); assert n <= 4, n
    print('  boxes', seen)
    assert tried >= 13 * len(HOSTILE), tried
    assert t.p.evaluate('({}).polluted') is None
    print('  hostile inputs tried:', tried, flush=True)

@test('security: changing the app in the browser does not open the admin page, because the server decides')
def _(t):
    t.signin(); t.see('Hi, Jordan')
    # what someone with the developer tools can do: flags in storage, a saved state that claims to be the admin, the address bar
    t.p.evaluate("""() => { for (const k of ['admin', 'isAdmin', 'role', 'calicoach-admin']) localStorage.setItem(k, 'true');
      for (const k of Object.keys(localStorage)) { try { const o = JSON.parse(localStorage.getItem(k)); if (o && typeof o === 'object') { o.admin = true; o.isAdmin = true; o.role = 'admin'; localStorage.setItem(k, JSON.stringify(o)); } } catch {} } }""")
    t.p.reload(); t.see('Hi, Jordan'); t.p.wait_for_timeout(600); expect(t.p.get_by_role('link', name='Admin')).to_have_count(0)
    for h in ['/admin', '/admin/', '/ADMIN', '//admin', '/admin?admin=true', '/skills/../admin', '/%61dmin']:
        t.p.evaluate('h => { location.hash = h }', h); t.p.wait_for_timeout(300)
        body = t.p.locator('#root').inner_text(); assert 'Total accounts' not in body and 'waiting' not in body, h
        assert t.p.get_by_role('button', name='Built').count() == 0, h

@test('security: a link or picture sent with a request can only show on the admin page as a YouTube video or a JPEG')
def _(t):
    t.fake.waiting = [
        {'id': 'x1', 'name': '<img src=x onerror=window.pwned=1>', 'kind': None, 'link': 'javascript:window.pwned=1', 'image': 'https://evil.example/track.gif', 'created_at': '2026-12-20T10:00:00Z'},
        {'id': 'x2', 'name': 'Phish', 'kind': None, 'link': 'https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ', 'image': 'data:image/svg+xml,<svg onload=alert(1)>', 'created_at': '2026-12-20T11:00:00Z'}]
    t.signin('admin@test.dev'); t.see('Hi, Jordan'); t.p.get_by_role('link', name='Admin').click(); t.see('2 waiting')
    expect(t.p.locator('.request')).to_have_count(2); expect(t.p.locator('.request a')).to_have_count(0); expect(t.p.locator('.request img')).to_have_count(0)
    assert t.p.evaluate('window.pwned') is None

@test('credits: every figure names its makers, the credits page names everyone, and each link is right')
def _(t):
    t.guest(); t.p.evaluate("location.hash='/weights/library'"); t.p.locator('.liftpick').first.click(); t.agree_if_asked()
    credit = t.p.locator('.demo-credit').first; expect(credit).to_be_visible(timeout=15000)
    for w in ['Charleeh', 'BodyParts3D', 'Z-Anatomy', 'CC BY-SA 4.0']: expect(credit).to_contain_text(w)
    credit.get_by_role('link').click(); t.see('Gauthier Kervyn')  # only on the credits page, unlike the names in the figure's own line
    body = t.p.locator('#root').inner_text()
    for w in ['Charleeh', '© The Database Center for Life Science licensed under CC Attribution 4.0 International', 'Gauthier Kervyn', 'MakeHuman', 'three.js', 'Archivo', 'React', 'Free Exercise DB', 'Ollie Jennings']: assert w in body, w
    assert not t.overflow()
    hrefs = t.p.eval_on_selector_all('#root a[href^="http"]', 'a => a.map(x => [x.href, x.rel])'); assert hrefs and all(h.startswith('https://') and 'noopener' in r for h, r in hrefs), hrefs

@test('legal: the pages cover the two safety questions, photos for adults, and what is saved')
def _(t):
    t.open(); body = lambda: re.sub(r'\s+', ' ', t.p.locator('main.legal').inner_text())
    t.p.goto(BASE + '#/terms'); t.see('Terms of use'); s = body(); assert all(x in s for x in ['paralysis or death', 'Use safety bars or a spotter', 'at my own risk', 'only if you are 18 or older', 'January 2, 2027']), s[:300]
    t.p.goto(BASE + '#/privacy'); t.see('Your confirmations'); s = body(); assert all(x in s for x in ['the version of its wording, and the time', 'We don’t ask for or save your age or date of birth', 'for people 18 and older only', 'They are deleted with your account']), s[:300]
    t.p.goto(BASE + '#/health-data'); t.see('Consumer health data'); s = body(); assert all(x in s for x in ['progress photos (18 and older only)', 'We also keep your confirmations']), s[:300]; assert not t.overflow()

@test('legal: an account is told once when the terms change, and a guest is not asked')
def _(t):
    t.signin(); t.see('We updated our terms'); t.click('OK', True); t.gone('We updated our terms'); t.p.wait_for_timeout(1500)
    t.p.reload(); t.see('Hi, Jordan'); t.p.wait_for_timeout(500); t.gone('We updated our terms')

@test('weights: library figures load when opened, play, and say so when they cannot')
def _(t):
    t.guest(); p = t.p; p.evaluate("location.hash='/weights/library'"); fetched = []; p.on('request', lambda r: fetched.append(r.url))
    p.wait_for_timeout(500); assert not [u for u in fetched if 'moves2' in u or 'libfigs' in u], fetched
    for name, id_ in [('Atlas Stones', 'w_atlas_stones'), ('Kettlebell Halo', 'w_kettlebell_halo'), ('Seated Leg Tucks', 'w_seated_flat_bench_leg_pull_in'), ('Hurdle Hops', 'w_hurdle_hops'), ('Tire Flip', 'w_tire_flip'), ('Band Pull Apart', 'w_band_pull_apart')]:
        p.get_by_label('Find an exercise').fill(name); p.locator('.liftpick').filter(has=p.get_by_text(name, exact=True)).first.click()
        expect(p.locator('.sheet .demo[data-state=on]')).to_have_attribute('data-demo', id_, timeout=60000)
        t.see('Common mistakes'); assert p.locator('.sheet .demo-map img').evaluate('i => i.complete && i.naturalWidth > 0') or p.wait_for_timeout(1500) or p.locator('.sheet .demo-map img').evaluate('i => i.complete && i.naturalWidth > 0'), name
        assert p.locator('.sheet ol li').count() >= 3, name; assert not t.overflow(), name; t.close_sheet()
    assert len([u for u in fetched if 'moves2' in u]) == 1, 'the library moves are fetched once'

@test('offline: reload the app with no connection', sw=True)
def _(t):
    t.guest(); t.p.wait_for_timeout(1500); t.p.reload(); t.p.wait_for_timeout(1500)
    t.ctx.set_offline(True); t.fake.down = True
    t.p.reload(); t.see('Start workout')
    for tab in ['Skills', 'Cardio', 'Progress', 'Profile', 'Home']: t.section(tab); t.p.wait_for_timeout(200)
    t.click('Start workout'); t.click('Done set'); t.see('Rest')

@test('offline: sign in with no connection')
def _(t):
    t.open(); t.ctx.set_offline(True); t.fake.down = True
    t.fill('Email', 'jordan@test.dev'); t.p.locator('input[type=password]').fill('password123'); t.b('Sign in', True).last.click(); t.see('offline')
    t.as_guest(); t.see('Start workout')

# ---------- Sweep: every button on every screen ----------
@test('sweep: click every button on every screen', nets=('fast',))
def _(t):
    t.guest(); problems = []
    def settle():
        # A sheet or a started workout can appear a moment after the click on a slow machine. Leave both before going on,
        # or everything after it looks unclickable.
        for _ in range(8):
            if t.sheet().count(): t.p.keyboard.press('Escape'); t.p.wait_for_timeout(250); continue
            if t.p.get_by_text('Leave this workout?').count() == 0 and t.b('Exit').count():
                t.click('Exit'); t.p.wait_for_timeout(250)
                if t.b('Exit without saving').count(): t.click('Exit without saving'); t.p.wait_for_timeout(250)
                continue
            break
    for route in ['/', '/skills', '/skills/pullup', '/skills/handstand', '/cardio', '/progress', '/profile']:
        t.p.goto(BASE + '#' + route); t.p.wait_for_timeout(300)
        n = t.p.locator('main button:visible').count()
        for i in range(n):
            settle(); t.p.goto(BASE + '#' + route); t.p.wait_for_timeout(150); settle()
            btns = t.p.locator('main button:visible')
            if i >= btns.count(): break
            b = btns.nth(i); label = (b.get_attribute('aria-label') or b.inner_text() or '?').strip()[:30]
            if re.search('Clear all|Delete|Sign in|Import', label): continue
            try: b.click(timeout=10000)
            except Exception: problems.append(f'{route} "{label}": not clickable'); continue
            t.p.wait_for_timeout(500)
            if not t.p.locator('#root main, #root .sheet').count(): problems.append(f'{route} "{label}": blank screen')
            if t.overflow(): problems.append(f'{route} "{label}": sideways scroll')
            settle()
    assert not problems, '; '.join(problems[:8])

def png(colour, size=(1600, 2400)):
    from PIL import Image
    import io
    b = io.BytesIO(); Image.new('RGB', size, colour).save(b, 'PNG'); return {'name': 'me.png', 'mimeType': 'image/png', 'buffer': b.getvalue()}

def add_photo(t, colour, day):
    expect(t.p.get_by_role('button', name=re.compile('^(Set up progress photos|Add photo)$'))).to_be_visible()
    if t.b('Set up progress photos').count(): t.click('Set up progress photos'); t.agree()
    t.click('Add photo'); t.sheet().locator('input[type=file]').set_input_files(png(colour)); t.fill('Date taken', day); t.click('Save photo'); expect(t.sheet()).to_have_count(0, timeout=15000)

@test('photos: a timeline on progress and on a skill tree, then delete')
def _(t):
    t.signin(); t.section('Progress'); t.see('No photos yet')
    add_photo(t, 'red', '2026-10-01'); t.see('Add newer ones')
    add_photo(t, 'blue', '2026-12-20'); expect(t.b('Start: photo from')).to_be_visible(); expect(t.b('Now: photo from')).to_be_visible()
    add_photo(t, 'white', '2026-11-10'); expect(t.p.locator('.ph-line li')).to_have_count(3); expect(t.p.locator('.ph-line li').nth(1)).to_contain_text('Nov 10'); expect(t.p.locator('.ph-line li').last).to_contain_text('Now')
    assert len(t.fake.photos) == 3 and all(k.startswith('u-jordan/body/') and len(v) <= 400_000 and v[:2] == b'\xff\xd8' for k, v in t.fake.photos.items()), list(t.fake.photos)
    assert not t.overflow()
    t.p.goto(BASE + '#/skills/pullup'); t.see('Your progress photos'); t.see('No photos yet'); add_photo(t, 'green', '2026-12-01')
    assert sum(k.startswith('u-jordan/skill-pullup/') for k in t.fake.photos) == 1
    t.p.goto(BASE + '#/progress'); t.click('Now: photo from'); t.click('Delete photo'); t.click('Yes, delete it for good'); expect(t.p.locator('.ph-line li')).to_have_count(2); assert len(t.fake.photos) == 3

@test('photos: a guest does not see them, and nothing is sent')
def _(t):
    t.guest(); t.section('Progress'); t.see('Body weight'); t.gone('Physique photos'); t.gone('Add photo'); t.gone('Set up progress photos')
    assert not any('/storage/' in c[1] for c in t.fake.calls)

@test('photos: adults only. No upload before the answer, and going back saves nothing')
def _(t):
    t.signin(); t.section('Progress'); t.see('Physique photos'); t.see('No photos yet'); t.gone('Add photo')
    before = t.p.evaluate('JSON.stringify(localStorage)'); t.click('Set up progress photos'); t.see('Progress photos are for adults only.'); t.see('I am 18 or older, and these photos are only of me. I will not upload nude or sexual photos.')
    expect(t.b('I agree')).to_be_disabled(); assert not t.p.locator('input[type=file]').count(); t.p.locator('.waiver .check input').check(); t.click('Go back'); expect(t.sheet()).to_have_count(0); t.gone('Add photo')
    assert not t.fake.said and t.p.evaluate('JSON.stringify(localStorage)') == before, 'going back left something behind'
    t.fake.said_down = True; t.click('Set up progress photos'); expect(t.p.locator('.waiver .check input')).not_to_be_checked(); t.p.locator('.waiver .check input').check(); t.click('I agree'); t.see('Your answer wasn’t saved.'); t.gone('Add photo'); t.fake.said_down = False
    t.click('I agree'); expect(t.b('Add photo')).to_be_visible(); assert t.fake.said == {'u-jordan': {('photos18', '1')}}
    add_photo(t, 'red', '2026-10-01'); assert len(t.fake.photos) == 1; t.p.reload(); expect(t.b('Add photo')).to_be_visible()

@test('photos: hidden until the database file has been run, but photos from before stay')
def _(t):
    t.fake.sql021 = False; t.signin(); t.section('Progress'); t.see('Body weight'); t.p.wait_for_timeout(1000); t.gone('Physique photos'); t.gone('Set up progress photos'); t.p.goto(BASE + '#/skills/pullup'); t.see('Tap a step'); t.p.wait_for_timeout(500); t.gone('Your progress photos')
    t.fake.photos['u-jordan/body/2026-01-01-abcd.jpg'] = b'x'; t.p.goto(BASE + '#/progress'); t.see('Physique photos'); t.gone('Add photo'); t.gone('Set up progress photos')
    t.p.locator('.ph').first.click(); t.click('Delete photo'); t.click('Yes, delete it for good'); t.see('Photo deleted.'); assert not t.fake.photos; t.gone('Physique photos')

@test('waiver: heavy lifts ask before the steps, before adding and before starting, once')
def _(t):
    t.guest(); p = t.p; B = lambda n, **k: p.get_by_role('button', name=n, **k); row = lambda n: p.locator('.liftpick', has_text=n).first; stored = lambda: p.evaluate("Object.keys(localStorage).filter(k => k.includes('agreed'))")
    p.goto(BASE + '#/weights/library'); p.get_by_label('Find an exercise').fill('deadlift'); expect(row('Deadlift')).to_be_visible(); row('Deadlift').click()
    t.see('Heavy lifting can cause serious injury or death.'); t.see('I understand these risks and choose to do this at my own risk.'); assert not p.locator('.sheet figure.demo').count() and not p.get_by_text('How to do it').count(); expect(B('I agree')).to_be_disabled(); assert not t.overflow()
    B('Go back').click(); expect(t.sheet()).to_have_count(0)
    p.goto(BASE + '#/weights'); B('Legs', exact=True).click(); t.see('Heavy lifting'); B('Go back').click(); expect(t.sheet()).to_have_count(0); t.gone('Session in progress')
    B('Start an empty session').click(); p.get_by_label('Find an exercise').fill('my bench press max'); B('Add “my bench press max”').click(); t.see('Heavy lifting'); p.keyboard.press('Escape'); expect(p.locator('.waiver')).to_have_count(0); expect(p.locator('.liftcard')).to_have_count(0)
    p.get_by_label('Find an exercise').fill('front squat'); row('Front squat').click(); t.agree(p); expect(p.locator('.liftcard')).to_have_count(1); assert not stored(), 'a guest answer was written down'
    B('Discard').click(); B('Legs', exact=True).click(); expect(p.locator('.liftcard')).to_have_count(6); assert not p.locator('.waiver').count()
    B('Discard').click(); p.reload(); p.goto(BASE + '#/weights'); B('Legs', exact=True).click(); t.see('Heavy lifting')
    B('Go back').click(); B('Pull', exact=True).click(); expect(p.locator('.liftcard')).to_have_count(6)  # nothing heavy in it

@test('waiver: flips ask on the skill, a direct link, goals, a new skill, Build a workout and a planned workout')
def _(t):
    t.guest(); p = t.p; B = lambda n, **k: p.get_by_role('button', name=n, **k); asks = lambda: t.see('paralysis or death')
    p.goto(BASE + '#/skills/in/tricks'); expect(p.locator('.skillcard', has_text='Backflip').first).to_be_visible(); p.locator('.skillcard', has_text='Backflip').first.click(); asks(); assert not p.locator('.tree').count()
    B('Go back').click(); expect(p.locator('.skillcard').first).to_be_visible(); p.goto(BASE + '#/skills/frontflip'); asks(); assert not p.locator('.tree').count()
    p.goto(BASE + '#/skills'); B('New skill').click(); t.fill('Skill name', 'Backflip'); t.see('after a short safety question'); assert not p.locator('.steplist').count(); B(re.compile('^(Add skill|Open this skill)$')).click(); asks(); B('Go back').click(); t.sheet().get_by_role('button', name='Close').click()
    p.goto(BASE + '#/build'); B('Add exercises').click(); t.sheet().get_by_label('Search exercises').fill('backflip'); p.locator('.liftrow .thumb').first.click(); asks(); B('Go back').click(); p.locator('.liftpick').first.click(); asks(); B('Go back').click(); expect(p.locator('.waiver')).to_have_count(0); expect(p.locator('.liftpick').first).to_have_attribute('aria-pressed', 'false')
    p.goto(BASE + '#/profile'); p.get_by_role('button', name=re.compile('Goals')).first.click(); B('Show all skills').click(); p.locator('details.goalcat', has_text='Flips').locator('summary').click(); chip = t.sheet().get_by_role('button', name='Backflip', exact=True); chip.click(); asks(); B('Go back').click(); expect(chip).to_have_attribute('aria-pressed', 'false')
    chip.click(); t.agree(); expect(chip).to_have_attribute('aria-pressed', 'true'); p.goto(BASE + '#/skills/frontflip'); expect(p.locator('.tree')).to_be_visible()

@test('waiver: a saved workout and a workout in progress are kept, an account is asked once on any device, and offline is fine')
def _(t):
    t.seed(); r = t.fake.rows['u-jordan']; r['sessions'] = {'M1': {'n': 'Flip day', 'items': [{'exId': 'backflip', 'sets': 2, 'rest': 60}, {'exId': 'pushup', 'sets': 2, 'rest': 60}], 'mine': True}}
    act = {'id': 'a1', 'kind': 'M1', 'title': 'Flip day', 'date': '2026-12-27', 'startedAt': 1798390000000, 'pausedAt': None, 'pausedMs': 0, 'entries': [{'exId': 'backflip', 'sets': [{'done': True, 'reps': 2}, {'done': False}]}], 'rests': [60], 'idx': 0, 'rest': None}
    t.p.add_init_script("if (!localStorage['calicoach-active-u-jordan'] && !sessionStorage.x) { sessionStorage.x = 1; localStorage['calicoach-active-u-jordan'] = " + json.dumps(json.dumps(act)) + " }")
    t.signin(setup_done=False); t.see('Hi, Jordan'); keep = lambda: json.loads(t.p.evaluate("localStorage['calicoach-active-u-jordan']"))['entries'][0]['sets'][0]
    t.click('Resume workout'); t.see('paralysis or death'); t.see('Your workout in progress is kept.'); t.click('Go back'); t.see('Resume workout'); assert keep()['reps'] == 2
    t.fake.said_down = True; t.click('Resume workout'); t.p.locator('.waiver .check input').check(); t.click('I agree'); t.see('Your answer wasn’t saved.'); assert keep()['reps'] == 2; t.fake.said_down = False; t.click('I agree'); t.see('Flip day'); expect(t.p.get_by_role('progressbar', name=re.compile('Sets done: 1 of 2'))).to_be_visible()
    assert t.fake.said == {'u-jordan': {('tricks', '1')}}; t.click('Exit'); t.click('Save progress and exit'); t.click('Back to Home')
    # another device: the answer comes from the account
    ctx = t.p.context.browser.new_context(viewport={'width': 390, 'height': 844}, service_workers='block'); ctx.route(API + '/**', t.fake.handle); two = ctx.new_page(); two.clock.set_system_time(FIXED); two.goto(BASE); two.get_by_label(re.compile('^Email')).fill('jordan@test.dev'); two.locator('input[type=password]').fill('password123'); two.get_by_role('button', name='Sign in', exact=True).last.click()
    expect(two.get_by_text('Hi, Jordan')).to_be_visible(timeout=20000); two.evaluate("location.hash = '/skills/backflip'"); expect(two.locator('.tree')).to_be_visible(); ctx.close()
    # offline, on a device where they agreed; heavy lifts were never agreed to, so those can't be saved now
    t.p.wait_for_timeout(1000); t.ctx.set_offline(True); t.p.evaluate("location.hash = '/skills/backflip'"); expect(t.p.locator('.tree')).to_be_visible(); t.p.evaluate("location.hash = '/'"); t.click('Start Flip day'); t.see('Done set')
    t.p.evaluate("location.hash = '/weights'"); t.click('Legs'); t.p.locator('.waiver .check input').check(); t.click('I agree'); t.see('You’re offline'); expect(t.p.locator('.liftcard')).to_have_count(0); t.ctx.set_offline(False)

@test('photos: clear all data and delete account remove the pictures')
def _(t):
    t.signin(); t.section('Progress'); add_photo(t, 'red', '2026-10-01')
    t.fake.photos['u-admin/body/2026-01-01-abcd.jpg'] = b'x'
    t.p.goto(BASE + '#/profile'); t.click('Clear all data'); t.click('Clear everything'); t.see('All data cleared.'); assert list(t.fake.photos) == ['u-admin/body/2026-01-01-abcd.jpg']
    t.fake.photos['u-jordan/skill-pullup/2026-01-01-abcd.jpg'] = b'x'
    while t.b('Skip for now').count(): t.click('Skip for now')
    if t.b('Go to Home').count(): t.click('Go to Home')
    t.p.goto(BASE + '#/profile'); t.click('Delete account'); t.fill('Type DELETE to confirm', 'DELETE'); t.click('Delete my account'); t.see('Master your'); assert list(t.fake.photos) == ['u-admin/body/2026-01-01-abcd.jpg']

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    # SHARD=1/3 runs every third test, so the suite can be split across machines.
    part, parts = [int(x) for x in os.environ.get('SHARD', '1/1').split('/')]
    for n, (name, fn, nets, sw) in enumerate(TESTS):
        if n % parts != part - 1: continue
        for net in nets:
            if ONLY and ONLY not in name: continue
            t = T(pw, browser, name, net, sw)
            try: fn(t); t.done()
            except Exception as e:
                ln = [f.lineno for f in traceback.extract_tb(e.__traceback__) if f.name == '_'][-1:] or [0]; ln = ln[0]
                msg = f'line {ln}: ' + str(e).split('\n')[0][:200]
                try: t.p.screenshot(path=f'/tmp/flexiq-fail-{re.sub("[^a-z]+","-",name.lower())[:40]}-{net}.png')
                except Exception: pass
                t.done(False, msg)
    browser.close()
srv.shutdown()
fails = [r for r in RESULTS if not r[1]]
print(f'\n{len(RESULTS)-len(fails)} passed, {len(fails)} failed')
sys.exit(1 if fails else 0)  # a failed test must fail the check that ran it
