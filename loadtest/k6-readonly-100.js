import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  scenarios: {
    read_only_students_100: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '10s', target: 10 },
        { duration: '10s', target: 25 },
        { duration: '10s', target: 50 },
        { duration: '20s', target: 100 },
        { duration: '30s', target: 100 },
        { duration: '10s', target: 0 },
      ],
      gracefulRampDown: '5s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.02'],
    http_req_duration: ['p(95)<2500'],
    checks: ['rate>0.98'],
  },
};

const BASE = (__ENV.BASE_URL || '').replace(/\/$/, '');
if (BASE !== 'https://devcollective-app.onrender.com') {
  throw new Error('Only the explicitly authorized DevCollective production host is permitted');
}

export default function () {
  const path = __ITER % 2 === 0 ? '/api/health' : '/';
  const result = http.get(BASE + path, {
    timeout: '10s',
    redirects: 0,
    tags: { endpoint: path },
    headers: { 'User-Agent': 'DevCollective-approved-k6-100vu-readonly' },
  });
  check(result, {
    'HTTP 200': (response) => response.status === 200,
    'no server errors': (response) => response.status < 500,
  });
  // At 100 VUs, around 10 requests/sec once steady; no login, DB writes, AI, or WS.
  sleep(10);
}
