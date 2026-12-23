"""small simulators used to check NET / bank numericals"""
from collections import deque
import itertools
def paging(ref,f,alg):
    m=[];n=0
    for i,p in enumerate(ref):
        if p in m:
            if alg=='LRU': m.remove(p); m.append(p)
            continue
        n+=1
        if len(m)==f:
            if alg=='OPT':
                v=max(m,key=lambda x:(ref[i+1:].index(x) if x in ref[i+1:] else 9**9)); m.remove(v)
            else: m.pop(0)
        m.append(p)
    return n
def rr(ps,q):  # [(name,arr,burst)]
    t=0;rem={n:b for n,a,b in ps};Q=deque();ps=sorted(ps,key=lambda x:x[1]);i=0;ct={}
    while rem:
        while i<len(ps) and ps[i][1]<=t: Q.append(ps[i][0]); i+=1
        if not Q: t=ps[i][1]; continue
        n=Q.popleft();r=min(q,rem[n]);t+=r;rem[n]-=r
        while i<len(ps) and ps[i][1]<=t: Q.append(ps[i][0]); i+=1
        if rem[n]: Q.append(n)
        else: del rem[n]; ct[n]=t
    tat={n:ct[n]-a for n,a,b in ps}; return ct,sum(tat.values())/len(ps),sum(tat[n]-b for n,a,b in ps)/len(ps)
def disk(head,req,alg,up=True,hi=199):
    s=0;r=list(req)
    if alg=='FCFS':
        for x in r: s+=abs(x-head);head=x
        return s
    if alg=='SSTF':
        while r: x=min(r,key=lambda y:abs(y-head)); s+=abs(x-head);head=x;r.remove(x)
        return s
    a=sorted(x for x in r if x>=head);b=sorted((x for x in r if x<head),reverse=True)
    seq=(a+([hi] if alg=='SCAN' and b else [])+b) if up else (b+([0] if alg=='SCAN' and a else [])+a)
    for x in seq: s+=abs(x-head);head=x
    return s
def vam(C,S,D):
    S=S[:];D=D[:];C=[r[:] for r in C]
    if sum(S)>sum(D): D.append(sum(S)-sum(D)); C=[r+[0] for r in C]
    elif sum(D)>sum(S): S.append(sum(D)-sum(S)); C.append([0]*len(D))
    R=set(range(len(S)));K=set(range(len(D)));cost=0
    pen=lambda v:(sorted(v)[1]-sorted(v)[0]) if len(v)>1 else sorted(v)[0]
    while R and K:
        P=[(pen([C[i][j] for j in K]),-min(C[i][j] for j in K),'r',i) for i in R]+[(pen([C[i][j] for i in R]),-min(C[i][j] for i in R),'c',j) for j in K]
        _,_,k,x=max(P)
        if k=='r': i=x;j=min(K,key=lambda j:C[i][j])
        else: j=x;i=min(R,key=lambda i:C[i][j])
        q=min(S[i],D[j]);cost+=q*C[i][j];S[i]-=q;D[j]-=q
        if S[i]==0 and len(R)>1 or (S[i]==0 and D[j]!=0): R.discard(i)
        elif D[j]==0: K.discard(j)
        else: R.discard(i)
        if not any(S[i] for i in R): break
    return cost
def transport(C,S,D):  # exact optimum by min-cost flow (successive shortest path)
    n,m=len(S),len(D);N=n+m+2;s,t=N-2,N-1;E=[]
    G=[[] for _ in range(N)]
    def add(u,v,c,w): G[u].append(len(E));E.append([v,c,w]);G[v].append(len(E));E.append([u,0,-w])
    for i in range(n): add(s,i,S[i],0)
    for j in range(m): add(n+j,t,D[j],0)
    for i in range(n):
        for j in range(m): add(i,n+j,10**9,C[i][j])
    cost=0
    while True:
        d=[10**9]*N;d[s]=0;pe=[-1]*N
        for _ in range(N):
            for u in range(N):
                for e in G[u]:
                    v,c,w=E[e]
                    if c>0 and d[u]+w<d[v]: d[v]=d[u]+w;pe[v]=e
        if d[t]>=10**9: return cost
        f=10**9;v=t
        while v!=s: f=min(f,E[pe[v]][1]);v=E[pe[v]^1][0]
        v=t
        while v!=s: E[pe[v]][1]-=f;E[pe[v]^1][1]+=f;v=E[pe[v]^1][0]
        cost+=f*d[t]
def tree(ino,post):
    if not ino: return ''
    r=post[-1];i=ino.index(r); return r+tree(ino[:i],post[:i])+tree(ino[i+1:],post[i:-1])
