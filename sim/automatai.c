/* Nepriklausoma automatų simuliacija C kalba: taisyklės perrašytos pagal dist/matematika.json, žaidimo kodas nenaudojamas.
   Paleidžia tools/automatai.mjs (jis iš JSON sugeneruoja lentelės.h). Generatorius – xoshiro256+. */
#include <math.h>
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "lenteles.h"
typedef struct { uint64_t s[4]; } R;
static __thread int PR; /* ar šiame raunde buvo premija: pakartotinis, nemokami, ×4 griūtis, 10+ grupė, lentyna */
static uint64_t rotl(uint64_t x, int k) { return (x << k) | (x >> (64 - k)); }
static double nx(R *r) { uint64_t *s = r->s, o = s[0] + s[3], t = s[1] << 17; s[2] ^= s[0]; s[3] ^= s[1]; s[1] ^= s[2]; s[0] ^= s[3]; s[2] ^= t; s[3] = rotl(s[3], 45); return (o >> 11) * 0x1.0p-53; }
static void seed(R *r, uint64_t z) { for (int i = 0; i < 4; i++) { z += 0x9e3779b97f4a7c15ull; uint64_t x = z; x = (x ^ (x >> 30)) * 0xbf58476d1ce4e5b9ull; x = (x ^ (x >> 27)) * 0x94d049bb133111ebull; r->s[i] = x ^ (x >> 31); } }
static void col(int G, R *r, int c, int *g) { int L = LEN[G][c], a = (int)(nx(r) * L); for (int k = 0; k < 3; k++) g[c * 3 + k] = REEL[G][c][(a + k) % L]; }
/* viena linija: bandomas kiekvienas mokantis simbolis atskirai ir imamas didžiausias */
static double lines(int G, const int *g, int wild) {
  double t = 0;
  for (int l = 0; l < 10; l++) { double best = 0; for (int s = 0; s < NS[G]; s++) { int n = 0; while (n < 5) { int x = g[n * 3 + LINE[l][n]]; if (x != s && x != wild) break; n++; } if (PAY[G][s][n] > best) best = PAY[G][s][n]; } t += best; }
  return t;
}
static double g0(R *r) { int g[15], w[5] = {0}, held = 0; for (int c = 0; c < 5; c++) col(0, r, c, g);
  for (int c = 1; c < 4; c++) for (int k = 0; k < 3; k++) if (g[c * 3 + k] == 6) w[c] = 1;
  for (int c = 0; c < 5; c++) if (w[c]) { held++; for (int k = 0; k < 3; k++) g[c * 3 + k] = 6; }
  double t = lines(0, g, 6); if (!held) return t; PR = 1;
  for (int c = 0; c < 5; c++) if (!w[c]) { col(0, r, c, g); if (c > 0 && c < 4 && (g[c * 3] == 6 || g[c * 3 + 1] == 6 || g[c * 3 + 2] == 6)) for (int k = 0; k < 3; k++) g[c * 3 + k] = 6; }
  return t + lines(0, g, 6); }
static double ways(const int *g) { double t = 0; for (int s = 0; s < 6; s++) { double w = 1; int n = 0; for (; n < 5; n++) { int m = 0; for (int k = 0; k < 3; k++) m += g[n * 3 + k] == s || g[n * 3 + k] == 6; if (!m) break; w *= m; } t += w * PAY[1][s][n]; } return t; }
static double g1(R *r) { double t = 0; int left = 1, given = 0, first = 1; while (left--) { int g[15], st = 0; for (int c = 0; c < 5; c++) col(1, r, c, g); for (int i = 0; i < 15; i++) st += g[i] == 7; double x = ways(g) + SCAT[1][st]; t += first ? x : 2 * x; if (st >= 3) { PR = 1; int a = 10; if (given + a > 100) a = 100 - given; given += a; left += a; } first = 0; } return t; }
static double drop(int G, R *r, int C, int H, int grow) { int g[49], L = LEN[G][0]; const int *re = REEL[G][0]; double t = 0; for (int i = 0; i < C * H; i++) g[i] = re[(int)(nx(r) * L)];
  for (int k = 1;; k++) { double x = 0; char del[49] = {0};
    if (G == 2) { int n[8] = {0}; for (int i = 0; i < 20; i++) n[g[i]]++; for (int s = 0; s < 8; s++) for (int j = 3; j >= 0; j--) if (n[s] >= LIM[G][j]) { x += PAY[G][s][j]; for (int i = 0; i < 20; i++) if (g[i] == s) del[i] = 1; break; } }
    else { char was[49] = {0}; for (int i = 0; i < 49; i++) if (!was[i]) { int st[49], top = 0, all[49], n = 0; st[top++] = i; was[i] = 1; while (top) { int a = st[--top], c = a / 7, h = a % 7; all[n++] = a; int nb[4] = {c ? a - 7 : -1, c < 6 ? a + 7 : -1, h ? a - 1 : -1, h < 6 ? a + 1 : -1}; for (int q = 0; q < 4; q++) if (nb[q] >= 0 && !was[nb[q]] && g[nb[q]] == g[i]) { was[nb[q]] = 1; st[top++] = nb[q]; } } if (n >= 5) { if (n >= 10) PR = 1; int j = 6; while (n < LIM[G][j]) j--; x += PAY[G][g[i]][j]; for (int q = 0; q < n; q++) del[all[q]] = 1; } } }
    if (x == 0) return t; if (grow && k >= 4) PR = 1; t += grow ? x * k : x; if (t >= CAP[G]) return t;
    for (int c = 0; c < C; c++) { int keep[7], n = 0; for (int h = H - 1; h >= 0; h--) if (!del[c * H + h]) keep[n++] = g[c * H + h]; for (int h = H - 1, q = 0; h >= 0; h--, q++) g[c * H + h] = q < n ? keep[q] : re[(int)(nx(r) * L)]; } } }
static double worth(R *r) { int x = (int)(nx(r) * 1000), i = 0; while (x >= VW[i]) x -= VW[i++]; return VAL[i]; }
static double g4(R *r) { int g[15], n = 0; double v = 0; for (int c = 0; c < 5; c++) col(4, r, c, g); for (int i = 0; i < 15; i++) if (g[i] == 7) { n++; v += worth(r); } double t = lines(4, g, 6); if (n < 6) return t; PR = 1;
  for (int left = 3; left && n < 15;) { int f = 0, e = 15 - n; while (e--) if (nx(r) < QNEW) { f++; v += worth(r); } n += f; left = f ? 3 : left - 1; } return t + v + (n == 15 ? FULL : 0); }
static double g5(R *r) { double t = 0; int left = 1, given = 0, star = -1; while (left--) { int g[15], sc = 0; for (int c = 0; c < 5; c++) col(5, r, c, g); for (int i = 0; i < 15; i++) sc += g[i] == 8; t += lines(5, g, 8) + SCAT[5][sc];
    if (star >= 0) { int m = 0; for (int c = 0; c < 5; c++) m += g[c * 3] == star || g[c * 3 + 1] == star || g[c * 3 + 2] == star; t += 10 * PAY[5][star][m]; }
    if (sc >= 3) { PR = 1; int a = 10; if (given + a > 100) a = 100 - given; given += a; left += a; if (star < 0) star = (int)(nx(r) * 8); } } return t; }
typedef struct { int G; uint64_t n, seed; double a, q, mx, lost; uint64_t hit, over, big, cap, prem; } J;
static void *run(void *p) { J *j = p; R r; seed(&r, j->seed); for (uint64_t i = 0; i < j->n; i++) { double x; PR = 0; switch (j->G) { case 0: x = g0(&r); break; case 1: x = g1(&r); break; case 2: x = drop(2, &r, 5, 4, 1); break; case 3: x = drop(3, &r, 7, 7, 0); break; case 4: x = g4(&r); break; default: x = g5(&r); } if (x > j->mx) j->mx = x; if (x >= CAP[j->G]) { j->lost += x - CAP[j->G]; x = CAP[j->G]; j->cap++; } j->a += x; j->q += x * x; j->hit += x > 0; j->over += x > 1.000001; j->big += x >= 1000; j->prem += PR; } return 0; }
int main(int c, char **v) { int G = atoi(v[1]), T = atoi(v[3]); uint64_t N = strtoull(v[2], 0, 10), sd = c > 4 ? strtoull(v[4], 0, 10) : 1; pthread_t th[64]; J j[64]; memset(j, 0, sizeof j); for (int i = 0; i < T; i++) { j[i].G = G; j[i].n = N / T; j[i].seed = sd * 1000 + i; pthread_create(&th[i], 0, run, &j[i]); } J s = {0}; for (int i = 0; i < T; i++) { pthread_join(th[i], 0); s.n += j[i].n; s.a += j[i].a; s.q += j[i].q; s.hit += j[i].hit; s.over += j[i].over; s.big += j[i].big; s.cap += j[i].cap; s.lost += j[i].lost; s.prem += j[i].prem; if (j[i].mx > s.mx) s.mx = j[i].mx; }
  double m = s.a / s.n, d = sqrt(s.q / s.n - m * m); printf("{\"rounds\":%llu,\"rtp\":%.7f,\"se\":%.7f,\"sd\":%.3f,\"hit\":%.6f,\"over\":%.6f,\"big\":%llu,\"cap\":%llu,\"max\":%.4f,\"lost\":%.7f,\"prem\":%llu}\n", (unsigned long long)s.n, m, d / sqrt(s.n), d, (double)s.hit / s.n, (double)s.over / s.n, (unsigned long long)s.big, (unsigned long long)s.cap, s.mx, s.lost / s.n, (unsigned long long)s.prem); }
