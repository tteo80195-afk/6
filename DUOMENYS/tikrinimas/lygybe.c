// Tiksli 2–4 rankų lygybė, pilnas likusių bendrų kortų perrinkimas. Įvestis: eilutės "rankos_sk lentos_sk k k k ..." (korta = rangas*4+spalva, 0..51)
#include <stdio.h>
#include <string.h>
static int ev(const int*c){int n[13]={0},s[4]={0},m=0;unsigned sm[4]={0};for(int i=0;i<7;i++){int r=c[i]>>2,q=c[i]&3;n[r]++;s[q]++;sm[q]|=1u<<r;m|=1<<r;}
#define ST(x) ({int R=-1;unsigned X=(x);for(int h=12;h>=4;h--)if(((X>>(h-4))&31)==31){R=h;break;}if(R<0&&(X&0x100F)==0x100F)R=3;R;})
 for(int q=0;q<4;q++)if(s[q]>=5){int h=ST(sm[q]);if(h>=0)return 8<<20|h;}
 int q4=-1,t[2]={-1,-1},p[3]={-1,-1,-1},nt=0,np=0;for(int r=12;r>=0;r--){if(n[r]==4)q4=r;else if(n[r]==3){if(nt<2)t[nt++]=r;}else if(n[r]==2&&np<3)p[np++]=r;}
 #define KICK(ex1,ex2,k) ({int v=0,z=k;for(int r=12;r>=0&&z;r--)if(n[r]&&r!=(ex1)&&r!=(ex2)){v=v<<4|r;z--;}v;})
 if(q4>=0)return 7<<20|q4<<4|KICK(q4,-1,1);
 if(nt&&(nt>1||np)){int b=nt>1?t[1]:-1;if(np&&p[0]>b)b=p[0];return 6<<20|t[0]<<4|b;}
 for(int q=0;q<4;q++)if(s[q]>=5){int v=0,z=5;for(int r=12;r>=0&&z;r--)if(sm[q]>>r&1){v=v<<4|r;z--;}return 5<<20|v;}
 int h=ST(m);if(h>=0)return 4<<20|h;
 if(nt)return 3<<20|t[0]<<8|KICK(t[0],-1,2);
 if(np>1)return 2<<20|p[0]<<8|p[1]<<4|KICK(p[0],p[1],1);
 if(np)return 1<<20|p[0]<<12|KICK(p[0],-1,3);
 return KICK(-1,-1,5);}
int main(){int H,B;while(scanf("%d %d",&H,&B)==2){int h[4][2],b[5];char u[52]={0};for(int i=0;i<H;i++)for(int j=0;j<2;j++){scanf("%d",&h[i][j]);u[h[i][j]]=1;}for(int i=0;i<B;i++){scanf("%d",&b[i]);u[b[i]]=1;}
 int d[52],n=0;for(int i=0;i<52;i++)if(!u[i])d[n++]=i;int k=5-B,x[5];double e[4]={0};long T=0;for(int i=0;i<k;i++)x[i]=i;
 for(;;){int c[7];for(int i=0;i<B;i++)c[i]=b[i];for(int i=0;i<k;i++)c[B+i]=d[x[i]];int best=-1,w=0,v[4];for(int i=0;i<H;i++){c[5]=h[i][0];c[6]=h[i][1];v[i]=ev(c);if(v[i]>best){best=v[i];w=1;}else if(v[i]==best)w++;}for(int i=0;i<H;i++)if(v[i]==best)e[i]+=1./w;T++;
  int i=k-1;while(i>=0&&x[i]==n-k+i)i--;if(i<0)break;x[i]++;for(int j=i+1;j<k;j++)x[j]=x[j-1]+1;}
 for(int i=0;i<H;i++)printf("%.6f%c",e[i]/T,i<H-1?' ':'\n');}}
