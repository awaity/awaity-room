// Offline soft shadows for the room. The browser only reads the RGB irradiance.
#include <stdio.h>
#include <stdint.h>
#include <stdlib.h>
#include <math.h>
#include <omp.h>

typedef struct { float x,y,z; } V;
typedef struct { V a,b,c,center; } Tri;
typedef struct { V min,max; int start,count,left,right; } Node;
typedef struct { unsigned char r,g,b,style; } Paint;
static Tri *tris;
static Node *nodes;
static int used;

static inline V v(float x,float y,float z){return (V){x,y,z};}
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);}
static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V scale(V a,float k){return v(a.x*k,a.y*k,a.z*k);}
static inline V mul(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline V cross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline V unit(V a){return scale(a,1/sqrtf(dot(a,a)+1e-16f));}
static inline V mn(V a,V b){return v(fminf(a.x,b.x),fminf(a.y,b.y),fminf(a.z,b.z));}
static inline V mx(V a,V b){return v(fmaxf(a.x,b.x),fmaxf(a.y,b.y),fmaxf(a.z,b.z));}
static inline float axis(V a,int k){return k==0?a.x:k==1?a.y:a.z;}
static int build(int start,int count){
  int id=used++;
  Node *n=&nodes[id];
  n->min=v(100,100,100); n->max=v(-100,-100,-100);
  for(int i=start;i<start+count;i++){
    Tri t=tris[i];
    n->min=mn(n->min,mn(t.a,mn(t.b,t.c)));
    n->max=mx(n->max,mx(t.a,mx(t.b,t.c)));
  }
  V size=sub(n->max,n->min);
  int k=size.x>size.y?0:1;
  if(size.z>axis(size,k)) k=2;
  float pivot=axis(add(n->max,n->min),k)*.5f;
  int j=start;
  if(count>6){
    for(int i=start;i<start+count;i++) if(axis(tris[i].center,k)<pivot){
      Tri t=tris[j]; tris[j++]=tris[i]; tris[i]=t;
    }
    if(j==start||j==start+count)j=start+count/2;
    n->left=build(start,j-start); n->right=build(j,start+count-j);
  }else {n->start=start;n->count=count;}
  return id;
}
static int occluded(V o,V d,V inv,float limit,int id){
  const Node *n=&nodes[id];
  V a=mul(sub(n->min,o),inv), b=mul(sub(n->max,o),inv), lo=mn(a,b), hi=mx(a,b);
  if(fmaxf(fmaxf(lo.x,lo.y),fmaxf(lo.z,0))>fminf(fminf(hi.x,hi.y),fminf(hi.z,limit)))return 0;
  if(!n->count)return occluded(o,d,inv,limit,n->left)||occluded(o,d,inv,limit,n->right);
  for(int i=n->start;i<n->start+n->count;i++){
    Tri t=tris[i];
    V p=cross(d,t.c), s=sub(o,t.a);
    float det=dot(t.b,p);
    if(fabsf(det)<1e-11f)continue;
    float u=dot(s,p)/det;
    if(u<0||u>1)continue;
    V q=cross(s,t.b);
    float r=dot(d,q)/det;
    if(r<0||u+r>1)continue;
    float h=dot(t.c,q)/det;
    if(h>1e-5f&&h<limit)return 1;
  }
  return 0;
}
static int clear(V o,V d,float lim){return !occluded(o,d,v(1/d.x,1/d.y,1/d.z),lim,0);}
static inline float rnd(unsigned *seed){*seed=*seed*1664525u+1013904223u;return (float)(*seed>>8)/16777216.f;}
static unsigned char encode(float value){return fminf(255,sqrtf(value)*96.f+.5f);}
typedef struct {V center,extent,power;float bias;} Lamp;
static const Lamp lights[]={
  {{1.26,1.51,1.90},{.02,.48,1.26},{.79,2.68,3.18},.60}, // window
  {{-.83,1.37,.212},{.025,.345,.024},{.64,.065,.025},.083}, // red strip
  {{-.16,2.04,.255},{.76,.10,.016},{.28,.096,.036},.18}, // marquee
  {{-1.03,1.65,2.83},{.06,.25,.26},{.47,.16,.055},.20}, // entry sconce
  {{.48,2.12,2.01},{.53,.04,.45},{.21,.31,.27},.41}, // roof bounce
  {{.92,1.25,.39},{.21,.02,.04},{.017,.066,.068},.06}, // CRT
  {{.80,1.01,2.29},{.08,.05,.05},{.008,.043,.035},.023}, // display
};
int main(int argc,char **argv){
  int samples=argc>1?atoi(argv[1]):24;
  if(samples<1||samples>512)return 1;
  FILE *in=fopen(".bake/geometry","rb");
  int count,nt;
  if(!in||fread(&count,4,1,in)!=1||fread(&nt,4,1,in)!=1)return 2;
  V *points=malloc(count*sizeof(V)), *normals=malloc(count*sizeof(V));
  Paint *paints=malloc(count*sizeof(Paint));
  tris=malloc(nt*sizeof(Tri)); nodes=calloc(nt*2,sizeof(Node));
  if(fread(points,sizeof(V),count,in)!=count||fread(normals,sizeof(V),count,in)!=count)return 3;
  for(int i=0;i<nt;i++){
    unsigned ids[3]; if(fread(ids,4,3,in)!=3)return 4;
    V a=points[ids[0]],b=points[ids[1]],c=points[ids[2]];
    tris[i]=(Tri){a,b,c,scale(add(a,add(b,c)),1.f/3)};
  }
  if(fread(paints,sizeof(Paint),count,in)!=count)return 5;
  fclose(in);
  build(0,nt);
  for(int i=0;i<nt;i++){
    tris[i].b=sub(tris[i].b,tris[i].a);tris[i].c=sub(tris[i].c,tris[i].a);
  }
  unsigned char *rgb=calloc(count,3);
  #pragma omp parallel for schedule(dynamic,256)
  for(int i=0;i<count;i++){
    unsigned seed=107*(i+93u);
    V n=normals[i], p=add(points[i],scale(n,.0011f));
    if(paints[i].style==5)continue;
    float ao=0;
    for(int s=0;s<samples;s++){
      float t=rnd(&seed)*6.283185f, y=2*rnd(&seed)-1, r=sqrtf(1-y*y);
      V d=unit(add(n,v(cosf(t)*r,y,sinf(t)*r)));
      ao+=clear(p,d,.028f+.38f*rnd(&seed));
    }
    ao/=samples;
    V total=scale(v(.106,.128,.121),(.19+ao*.81)*(.77+.23*n.y));
    for(unsigned j=0;j<sizeof(lights)/sizeof(Lamp);j++){
      Lamp l=lights[j];
      V diff=sub(l.center,p);
      if(dot(n,diff)<-sqrtf(dot(l.extent,l.extent)))continue;
      float sum=0;
      for(int s=0;s<samples;s++){
        float u=fmodf(s*.618034f+rnd(&seed)*.22f,1.f), b=(s+rnd(&seed))/samples;
        V q=v(2*u-1,2*b-1,2*fmodf(s*.4142f+rnd(&seed)*.23f,1.f)-1);
        V dir=add(diff,mul(q,l.extent));
        float len=sqrtf(dot(dir,dir));
        V d=scale(dir,1.f/len);
        float cosine=dot(d,n);
        if(cosine>0 && clear(p,d,len))sum+=cosine/(len*len+l.bias);
      }
      total=add(total,scale(l.power,sum/samples*(.59+.41*ao)));
    }
    rgb[3*i]=encode(total.x);rgb[3*i+1]=encode(total.y);rgb[3*i+2]=encode(total.z);
  }
  FILE *out=fopen(".bake/light.bin","wb");
  if(!out||fwrite(rgb,3,count,out)!=count)return 6;
  return fclose(out);
}
