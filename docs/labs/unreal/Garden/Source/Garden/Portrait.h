#pragma once
#include "Study.h"
#include <algorithm>

namespace Grove {
inline Vec Subtract(Vec A,Vec B) { return {A.X-B.X,A.Y-B.Y,A.Z-B.Z}; }
inline Vec Origin(const Joint& J) {return {J.Row[0][3],J.Row[1][3],J.Row[2][3]};}
inline Joint WithOffset(Joint J, Vec P) {
    J.Row[0][3]=P.X; J.Row[1][3]=P.Y; J.Row[2][3]=P.Z;
    return J;
}
inline Joint Compose(const Joint& A,const Joint& B) {
    Joint C{};
    for(int I=0;I<3;++I) for(int K=0;K<4;++K) {
        for(int J=0;J<3;++J) C.Row[I][K]+=A.Row[I][J]*B.Row[J][K];
        if(K==3) C.Row[I][K]+=A.Row[I][3];
    }
    return C;
}
// Only used on the torso and the neutral portrait, both rigid frames.
inline Joint RigidInverse(const Joint& J) {
    Joint R{};
    for(int I=0;I<3;++I) for(int K=0;K<3;++K) R.Row[I][K]=J.Row[K][I];
    return WithOffset(R,Subtract({},R.Apply(Origin(J),0)));
}
inline Joint YXZ(float Pitch,float Yaw,float Roll) {
    float A=std::cos(Pitch), B=std::sin(Pitch), C=std::cos(Yaw), D=std::sin(Yaw);
    float E=std::cos(Roll), F=std::sin(Roll);
    return {{{C*E+D*B*F,D*B*E-C*F,A*D,0},
             {A*F,A*E,-B,0},{C*B*F-D*E,D*F+C*B*E,C*A,0}}};
}
inline float Ease(float T,float A,float B){
    float S=std::clamp((T-A)/(B-A),0.f,1.f);
    return S*S*S*(S*(S*6.f-15.f)+10.f);
}
inline float Pulse(float T,float A,float B,float C,float D){
    return Ease(T,A,B)*(1.f-Ease(T,C,D));
}
inline double Noise(int I,int Channel){
    double V=std::sin(7.638*(I+1)+Channel*58.139)*1849.697;
    return V-std::floor(V);
}
inline float Blink(float Time,int Seed){
    double Period=3.26+2.52*Noise(Seed,15), Phase=Time/Period+Noise(Seed,14);
    int K=static_cast<int>(std::floor(Phase));
    float S=static_cast<float>((Phase-K)*Period-.24-Noise(K+Seed,41)*(Period-1.01));
    return Pulse(S,0,.079f,.119f,.287f)+(Noise(Seed+K,16)>.78?
        .81f*Pulse(S-.343f,0,.079f,.119f,.287f):0.f);
}
struct Signals {
    float Shut, IrisX, IrisY, Smile, Surprise, Turn, Pitch, Tilt, Recoil;
};
struct Targets {
    Vec Peer, Fruit, Eye;
    float Time, Seconds, CallAge, ImpactAge;
    bool Waiting, Refused;
};
// Rebuild the ten face joints in the current torso frame. No recorded
// gaze or reference impact from the browser is replayed here.
inline Signals Portray(int I,Joint* Bones,const FaceBind& Face,const Targets& Target) {
    const Joint Parent=Bones[2], Inverse=RigidInverse(Parent);
    const Vec Center=Origin(Face.Basis);
    const auto Angles = [&](Vec P) {
        auto V=Subtract(Inverse.Apply(P,1),Center);
        return Vec{std::clamp(std::atan2(V.X,V.Z),-1.15f,1.15f),
            std::clamp(-std::atan2(V.Y,std::hypot(V.X,V.Z)),-.45f,1.15f),0};
    };
    const float Age=Target.CallAge-I*.173f, Hold=Target.Waiting?.92f:0.f;
    float Eyes=std::max(Hold,Pulse(Age,.025f,.137f,1.15f,1.59f));
    float Head=std::max(Hold,Pulse(Age,.126f,.51f,1.24f,2.06f));
    float T=Target.Time-(I?0.f:.16f), Breath=std::sin(Target.Seconds*2.4f+2*I);
    float Focus=Pulse(T,2.14f,2.99f,4.02f,4.85f)+(Target.Refused?0.f:Ease(T,5.91f,6.87f));
    float Recoil=Pulse(Target.ImpactAge,I?.028f:.097f,.19f,.253f,.59f);
    float Smile=Target.Refused?-.14f*Pulse(T,3.75f,4.41f,5.14f,6.2f):
        .62f*Pulse(Target.Time-(I?0.f:.42f),3.71f,4.36f,5.25f,6.21f);
    float Nod=(I?-.06f:.093f)*Pulse(Target.Time-(I?0.f:.32f),3.98f,4.36f,4.56f,5.14f);
    Vec Subject=Blend(Angles(Target.Peer),Angles(Target.Fruit),Focus), Observer=Angles(Target.Eye);
    Vec Aim=Blend(Subject,Observer,Head), Iris=Blend(Subject,Observer,Eyes);
    float Turn=.84f*Aim.X+.024f*Breath, Pitch=.78f*Aim.Y+Nod-.082f*Recoil+.018f*Breath;
    float GazeX=std::clamp((Iris.X-Turn)*2.55f,-1.f,1.f);
    float GazeY=std::clamp((Pitch-Iris.Y)*2.5f,-1.f,1.f);
    float Side=I?1.f:-1.f, Tilt=Side*(.022f*Breath+.076f*Smile+.043f*Head);
    Vec Neck=Subtract(Center,{0,.108f,.018f});
    Joint Neutral=RigidInverse(Face.Basis);
    Joint Rotation=Compose(YXZ(Pitch,Turn,Tilt),Neutral);
    Bones[3]=Compose(Parent,WithOffset(Rotation,Subtract(Neck,Rotation.Apply(Neck,0))));
    Joint Base=Compose(Bones[3],Face.Basis);
    float Shut=std::max(Blink(Target.Seconds,I?9:4),.84f*Recoil);
    float Brow=.38f*Eyes+.6f*Recoil, Part=.18f*Head+.52f*Recoil+.05f*(1+Breath);
    float Bias=Side*(.13f+.2f*Smile);
    float Squeeze=(1-Shut)*(.045f*(1+Breath)+std::max(0.f,Smile)*.14f), Closed=Shut+Squeeze;
    float Pivot=Face.EyeLine-.017f, H=Face.Height;
    auto Move=[&](int J,float X,float Y,float Z,float S=1,float CenterY=0,float Slant=0){
        Joint Local={{{1,0,0,H*X},{Slant,S,0,H*(Y+CenterY*(1-S))},{0,0,1,H*Z}}};
        Bones[J]=Compose(Compose(Base,Local),Neutral);
    };
    Move(4,0,.018f*Squeeze,-.049f*Shut-.026f*Squeeze,1-.977f*Closed,Pivot);
    for(int D : {-1,1})
        Move(D<0?5:6,.052f*GazeX*(1-Closed),.029f*GazeY*(1-Closed)+.003f*Squeeze,
            -.025f*GazeX*D*(1-Closed)-.083f*Shut-.026f*Squeeze-.007f*std::abs(GazeX),
            1-.977f*Shut-.21f*Squeeze,Pivot);
    Move(7,0,-.066f*Closed+.021f*Squeeze+.006f*GazeY,.005f*Closed);
    Move(8,0,.026f*Closed+.021f*Squeeze,.009f*Closed);
    Move(9,0,.054f*Brow-.014f*Closed,-.005f*Brow,1,0,.039f*Bias);
    Move(10,0,.054f*Smile,.003f,1,0,.041f*Bias);
    Move(11,0,-.043f*Part,.009f*Part);
    Move(12,0,0,0,1+2.7f*Part,-.494f);
    return {Shut,GazeX,GazeY,Smile,Brow,Turn,Pitch,Tilt,Recoil};
}
}
