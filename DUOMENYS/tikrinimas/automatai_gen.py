"""Iš dist/matematika.json sukuria antraštę automatai.h (tik duomenys)."""
import json,sys
g=json.load(open(sys.argv[1]))["automatai"]["zaidimai"];o=[]
for k,z in g.items():
    J=z["juostos"];L=max(map(len,J));o.append(f"static const int {k}_n={len(J)};static const int {k}_len[]={{{','.join(str(len(x)) for x in J)}}};static const unsigned char {k}_j[][{L}]={{{','.join('{'+','.join(map(str,x))+'}' for x in J)}}};")
    P=[z["ismokos"].get(str(i),[0]) for i in range(9)];W=max(map(len,P));o.append(f"static const double {k}_p[][{W}]={{{','.join('{'+','.join(map(str,x))+'}' for x in P)}}};")
    if "linijos" in z:o.append(f"static const int {k}_l[][5]={{{','.join('{'+','.join(map(str,x))+'}' for x in z['linijos'])}}};static const int {k}_nl={len(z['linijos'])};")
    if "skliaidosIsmokos" in z:o.append(f"static const double {k}_s[]={{{','.join(map(str,z['skliaidosIsmokos']))}}};")
    o.append(f"static const double {k}_rtp={z['rtp']};")
z=g["koriai"];o.append(f"static const double kv[]={{{','.join(map(str,z['vertes']))}}};static const int kw[]={{{','.join(map(str,z['verciuSvoriai']))}}};static const double kq={z['naujoKorioTikimybe']},kpilna={z['pilnaLentyna']};")
open(sys.argv[2],"w").write("\n".join(o))
