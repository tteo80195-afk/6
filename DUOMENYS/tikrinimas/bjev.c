// Nepriklausoma blackjack simuliacija: 6 kaladės, S17, DAS, skaidymas iki 4, tūzai kartą, peek, 3:2, be pasidavimo
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <math.h>
static uint64_t s[4];static inline uint64_t rl(uint64_t x,int k){return x<<k|x>>(64-k);}
static inline uint64_t rn(){uint64_t r=rl(s[1]*5,7)*9,t=s[1]<<17;s[2]^=s[0];s[3]^=s[1];s[1]^=s[2];s[0]^=s[3];s[2]^=t;s[3]=rl(s[3],45);return r;}
static uint8_t d[312];static int p;
static inline int dr(){int j=p+(int)(((__uint128_t)rn()*(312-p))>>64);uint8_t t=d[j];d[j]=d[p];d[p]=t;p++;return t;}
typedef struct{int t,a,n,c0,c1;}H; // a = tūzai kaip 11
static inline void ad(H*h,int c){if(h->n==0)h->c0=c;else if(h->n==1)h->c1=c;h->n++;if(c==1){h->t+=11;h->a++;}else h->t+=c;while(h->t>21&&h->a){h->t-=10;h->a--;}}
// veiksmas: 0 stand 1 hit 2 double 3 split
static int act(H*h,int u,int canD,int canS){ // u: 2..11
 if(canS&&h->n==2&&h->c0==h->c1){int c=h->c0,y=0;switch(c){case 1:case 8:y=1;break;case 2:case 3:case 7:y=u<=7;break;case 4:y=u==5||u==6;break;case 6:y=u<=6;break;case 9:y=u<=6||u==8||u==9;}if(y)return 3;}
 int t=h->t;if(h->a){if(t>=19)return 0;int D=0;if(t==18)D=u>=3&&u<=6;else if(t==17)D=u>=3&&u<=6;else if(t>=15)D=u>=4&&u<=6;else D=u==5||u==6;
  if(D&&canD)return 2;if(t==18)return u>=9?1:0;return 1;}
 if(t>=17)return 0;if(t>=13)return u<=6?0:1;if(t==12)return u>=4&&u<=6?0:1;
 if(canD&&((t==11&&u<=10)||(t==10&&u<=9)||(t==9&&u>=3&&u<=6)))return 2;return 1;}
int main(int c,char**v){ // naudojimas: ./bjev a b up N sėkla  (kortos 1..10); EV kiekvieno pirmo veiksmo, kai dalytojas neturi blackjack
 int A=atoi(v[1]),B=atoi(v[2]),Up=atoi(v[3]);uint64_t N=strtoull(v[4],0,10),z=strtoull(v[5],0,10);for(int i=0;i<4;i++){z+=0x9e3779b97f4a7c15ull;uint64_t x=z;x=(x^x>>30)*0xbf58476d1ce4e5b9ull;x=(x^x>>27)*0x94d049bb133111ebull;s[i]=x^x>>31;}
 for(int i=0;i<312;i++){int r=i%13+1;d[i]=r>10?10:r;}
 for(int f=0;f<(A==B?4:3);f++){double S=0,Q=0;uint64_t n=0;while(n<N){p=0;int w[3]={A,Up,B};for(int q=0;q<3;q++)for(int i=q;i<312;i++)if(d[i]==w[q]){uint8_t t=d[i];d[i]=d[q];d[q]=t;break;}p=3;
  H h[4]={0},D={0};int nh=1;double b[4]={1,1,1,1};int done[4]={0};ad(&h[0],A);ad(&D,Up);ad(&h[0],B);ad(&D,dr());if(D.t==21)continue;n++;int up=Up==1?11:Up;double r=0;int first=1;
  for(int i=0;i<nh;i++){while(!done[i]){if(h[i].n==1){ad(&h[i],dr());if(h[i].c0==1&&nh>1){done[i]=1;break;}}
    int a=first?f:act(&h[i],up,h[i].n==2,nh<4&&!(h[i].c0==1&&nh>1));first=0;
    if(a==0)break;if(a==1){ad(&h[i],dr());if(h[i].t>21)break;}
    if(a==2){b[i]=2;ad(&h[i],dr());break;}
    if(a==3){int q=h[i].c0;H e={0};h[i]=e;ad(&h[i],q);h[nh]=e;ad(&h[nh],q);nh++;}}}
  int live=0;for(int i=0;i<nh;i++)if(h[i].t<=21)live=1;if(live)while(D.t<17)ad(&D,dr());
  for(int i=0;i<nh;i++){if(h[i].t>21)r-=b[i];else if(D.t>21||h[i].t>D.t)r+=b[i];else if(h[i].t<D.t)r-=b[i];}
  S+=r;Q+=r*r;}
  double m=S/n;printf("%s\"%s\":%.5f",f?",":"{",(const char*[]){"stovėti","imti","dubliuoti","skaidyti"}[f],m);}
 printf("}\n");}
