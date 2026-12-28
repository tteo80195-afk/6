// Vadovo nepriklausoma 6 automatų simuliacija, parašyta tik pagal dist/matematika.json taisykles.
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <math.h>
#include "automatai.h"
static uint64_t s[4];static inline uint64_t rl(uint64_t x,int k){return x<<k|x>>(64-k);}
static inline uint64_t rn(){uint64_t r=rl(s[1]*5,7)*9,t=s[1]<<17;s[2]^=s[0];s[3]^=s[1];s[1]^=s[2];s[0]^=s[3];s[2]^=t;s[3]=rl(s[3],45);return r;}
static inline int ri(int n){return ((rn()>>32)*(uint64_t)n)>>32;}
#define CAP 5000.
#define SPINC(k,g,c) {int L=k##_len[c],z=ri(L);for(int r=0;r<3;r++)g[c][r]=k##_j[c][(z+r)%L];}
static double gintaras(){int g[5][3],w[5]={0},any=0;for(int c=0;c<5;c++)SPINC(gintaras,g,c);double T=0;
 for(int pass=0;pass<2;pass++){for(int c=1;c<4;c++)if(!w[c])for(int r=0;r<3;r++)if(g[c][r]==6){w[c]=1;any=1;}
  for(int l=0;l<gintaras_nl;l++){int a=g[0][gintaras_l[l][0]],n=1;while(n<5&&(w[n]||g[n][gintaras_l[l][n]]==a))n++;T+=gintaras_p[a][n];}
  if(pass||!any)break;for(int c=0;c<5;c++)if(!w[c])SPINC(gintaras,g,c);}
 return T;}
static double wayS(int*sc){int g[5][3];for(int c=0;c<5;c++)SPINC(svente,g,c);double T=0;*sc=0;for(int c=0;c<5;c++)for(int r=0;r<3;r++)*sc+=g[c][r]==7;
 for(int a=0;a<6;a++){int n=0;double m=1;for(;n<5;n++){int k=0;for(int r=0;r<3;r++)k+=g[n][r]==a||g[n][r]==6;if(!k)break;m*=k;}if(n>=3)T+=m*svente_p[a][n];}
 if(*sc>5)*sc=5;return T+svente_s[*sc];}
static double svente(){int c;double T=wayS(&c);if(c>=3){int tot=10,i=0;while(i<tot&&T<CAP){i++;int q;T+=2*wayS(&q);if(q>=3){tot+=10;if(tot>100)tot=100;}}}return T;}
static double kalve(){int g[5][4];int L=kalve_len[0];double T=0;for(int c=0;c<5;c++)for(int r=0;r<4;r++)g[c][r]=kalve_j[0][ri(L)];
 for(int m=1;;m++){int n[8]={0};for(int c=0;c<5;c++)for(int r=0;r<4;r++)n[g[c][r]]++;int hit=0;for(int a=0;a<8;a++)if(n[a]>=6){hit|=1<<a;T+=m*kalve_p[a][n[a]>=12?3:n[a]>=10?2:n[a]>=8?1:0];}
  if(!hit||T>=CAP)return T;for(int c=0;c<5;c++){int k=3;for(int r=3;r>=0;r--)if(!(hit>>g[c][r]&1))g[c][k--]=g[c][r];while(k>=0)g[c][k--]=kalve_j[0][ri(L)];}}}
static double turgus(){int g[7][7];int L=turgus_len[0];double T=0;for(int c=0;c<7;c++)for(int r=0;r<7;r++)g[c][r]=turgus_j[0][ri(L)];
 for(;;){char v[7][7]={{0}},x[7][7]={{0}};int hit=0;for(int c=0;c<7;c++)for(int r=0;r<7;r++)if(!v[c][r]){int q[49],h=0,t=0,a=g[c][r];q[t++]=c*7+r;v[c][r]=1;while(h<t){int C=q[h]/7,R=q[h]%7;h++;static const int d[4][2]={{1,0},{-1,0},{0,1},{0,-1}};for(int k=0;k<4;k++){int X=C+d[k][0],Y=R+d[k][1];if(X>=0&&X<7&&Y>=0&&Y<7&&!v[X][Y]&&g[X][Y]==a){v[X][Y]=1;q[t++]=X*7+Y;}}}
   if(t>=5){hit=1;for(int k=0;k<t;k++)x[q[k]/7][q[k]%7]=1;T+=turgus_p[a][t>=25?6:t>=17?5:t>=13?4:t>=10?3:t>=8?2:t>=6?1:0];}}
  if(!hit||T>=CAP)return T;for(int c=0;c<7;c++){int k=6;for(int r=6;r>=0;r--)if(!x[c][r])g[c][k--]=g[c][r];while(k>=0)g[c][k--]=turgus_j[0][ri(L)];}}}
static inline double kval(){int x=ri(1000),i=0;while(x>=kw[i])x-=kw[i++];return kv[i];}
static double koriai(){int g[5][3];for(int c=0;c<5;c++)SPINC(koriai,g,c);double T=0;int n=0;for(int c=0;c<5;c++)for(int r=0;r<3;r++)n+=g[c][r]==7;
 for(int l=0;l<koriai_nl;l++){int a=g[0][koriai_l[l][0]],k=1;if(a==7)continue;while(k<5&&(g[k][koriai_l[l][k]]==a||g[k][koriai_l[l][k]]==6))k++;T+=koriai_p[a][k];}
 if(n>=6){double V=0;for(int i=0;i<n;i++)V+=kval();int left=3;uint64_t th=(uint64_t)(kq*18446744073709551615.);while(left&&n<15){int nw=0;for(int e=15-n;e>0;e--)if(rn()<th){nw++;V+=kval();}n+=nw;left=nw?3:left-1;}if(n==15)V+=kpilna;T+=V;}
 return T;}
static double obs1(int*sc,int sp){int g[5][3];for(int c=0;c<5;c++)SPINC(observatorija,g,c);double T=0;*sc=0;for(int c=0;c<5;c++)for(int r=0;r<3;r++)*sc+=g[c][r]==8;if(*sc>5)*sc=5;
 for(int l=0;l<observatorija_nl;l++){double b=0;for(int a=0;a<8;a++){int k=0;while(k<5&&(g[k][observatorija_l[l][k]]==a||g[k][observatorija_l[l][k]]==8))k++;if(observatorija_p[a][k]>b)b=observatorija_p[a][k];}T+=b;}
 if(sp>=0){int n=0;for(int c=0;c<5;c++)n+=g[c][0]==sp||g[c][1]==sp||g[c][2]==sp;T+=10*observatorija_p[sp][n];}
 return T+observatorija_s[*sc];}
static double observatorija(){int c;double T=obs1(&c,-1);if(c>=3){int sp=ri(8),tot=10,i=0;while(i<tot&&T<CAP){i++;int q;T+=obs1(&q,sp);if(q>=3){tot+=10;if(tot>100)tot=100;}}}return T;}
int main(int c,char**v){struct{const char*n;double(*f)();double r;}G[]={{"gintaras",gintaras,gintaras_rtp},{"svente",svente,svente_rtp},{"kalve",kalve,kalve_rtp},{"turgus",turgus,turgus_rtp},{"koriai",koriai,koriai_rtp},{"observatorija",observatorija,observatorija_rtp}};
 uint64_t N=strtoull(v[2],0,10),z=strtoull(v[3],0,10);for(int i=0;i<4;i++){z+=0x9e3779b97f4a7c15ull;uint64_t x=z;x=(x^x>>30)*0xbf58476d1ce4e5b9ull;x=(x^x>>27)*0x94d049bb133111ebull;s[i]=x^x>>31;}
 for(int i=0;i<6;i++)if(!strcmp(G[i].n,v[1])){double S=0,Q=0,M=0;uint64_t h=0,w=0;for(uint64_t k=0;k<N;k++){double x=G[i].f();if(x>CAP)x=CAP;S+=x;Q+=x*x;h+=x>0;w+=x>1.0000001;if(x>M)M=x;}double m=S/N,sd=sqrt(Q/N-m*m),e=sd/sqrt(N);
  printf("%-14s RTP %.4f%% (rodo %.4f%%, skirtumas %+.4f pp, %.1f sigma) sd %.1f grąžina ką nors %.2f%% daugiau nei statyta %.2f%% maks ×%.0f\n",v[1],100*m,100*G[i].r,100*(m-G[i].r),(m-G[i].r)/e,sd,100.*h/N,100.*w/N,M);}}
