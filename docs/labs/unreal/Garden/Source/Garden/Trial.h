#pragma once
#include "Portrait.h"

namespace Grove {
enum class Holder { Carrier, Visitor, Air, Ground };
inline const char* Label(Holder H) {
    switch(H) {
        case Holder::Carrier: return "carrier";
        case Holder::Visitor: return "visitor";
        case Holder::Air: return "falling";
        default: return "landed";
    }
}
inline float Distance(Vec A,Vec B) {
    Vec D=Subtract(A,B);
    return std::sqrt(D.X*D.X+D.Y*D.Y+D.Z*D.Z);
}
// Check the actual skinned palms, including the separate finger joints.
// A fingertip close to the opposite fruit hemisphere cannot claim the fruit.
inline float HandGap(const Study& S,const Frame& F,int Branch,int I) {
    const int Hand=I?18:15, Fingers=I?26:25;
    const Vec P=Branch?F.Retained:F.Fruit;
    float Best=1e6f;
    for (const auto& V:S.Models[3+I].Points) {
        if (V.First!=Hand && V.First!=Fingers) continue;
        const Vec Q=Skin(V,F.Bones[Branch][I],false);
        if(Q.Y<=P.Y && (I?Q.X>=P.X-.01f:Q.X<=P.X+.01f))
            Best=std::min(Best,Distance(Q,P)-S.Radius);
    }
    return Best;
}

struct Trial {
    U32 Step=0, Clock=0, Impact=0;
    int Call=-360;
    Holder Owner=Holder::Carrier;
    bool Blocked=false, Paused=false, Refused=false, Near=false;
    float Gap=-1;
    Joint Pose[2][27]{};
    Signals Faces[2]{};

    bool Finished(const Study& S) const {return Step+1>=S.Frames.size();}
    bool Waiting() const {return Blocked && Step>=90;}
    bool Released() const {return Owner==Holder::Air || Owner==Holder::Ground;}
    void Reset(bool Decline=false) { *this=Trial{}; Refused=Decline; }
    void Notice() { Call=static_cast<int>(Clock); }
    void BenchmarkCue() {
        if(Step==51) Notice();
    }
    void ToggleBlock() {
        if(Step>90) Reset();
        Blocked=!Blocked;
        Paused=false;
        Notice();
    }
    void Observe(Vec Eye) {
        // Hysteresis prevents repeated turns when standing near the outer edge.
        const float D=Distance(Eye,{0,2.55f,.1f});
        if (!Near && D<1.65f) {Near=true; Notice();}
        if (D>2.05f) Near=false;
    }
    bool Land() {
        if (Owner!=Holder::Air || Paused) return false;
        Owner=Holder::Ground;
        Impact=Step;
        return true;
    }
    Vec Support(const Study& S) const {
        return Refused?S.Frames[Step].Retained:S.Frames[Step].Fruit;
    }
    // The adapter hands the body to Chaos only on the release edge.
    bool Advance(const Study& S) {
        if(Paused || Finished(S)) return false;
        ++Clock;
        if(Waiting()) return false;
        ++Step;
        if (Step==S.Give && Owner==Holder::Carrier) {
            const auto& F=S.Frames[Step];
            Gap=std::max(std::abs(HandGap(S,F,Refused,0)),std::abs(HandGap(S,F,Refused,1)));
            if(Gap<.03f && !Refused) Owner=Holder::Visitor;
            else Refused=true;
        }
        if(Step==S.Drop && Owner==Holder::Visitor) {
            Owner=Holder::Air;
            return true;
        }
        return false;
    }
    void Evaluate(const Study& S,Vec Eye,Vec Fruit) {
        const auto& Base=S.Frames[Step].Bones[Refused?1:0];
        std::memcpy(Pose,Base,sizeof(Pose));
        const float Dt=1.f/S.Hz;
        for(int I=0;I<2;++I) {
            const Vec Peer=Base[1-I][2].Apply(Origin(S.Faces[1-I].Basis),1);
            Faces[I]=Portray(I,Pose[I],S.Faces[I],{
                Peer,Fruit,Eye,Step*Dt,Clock*Dt,(int(Clock)-Call)*Dt,
                Impact?(Step-Impact)*Dt:-1.f,Waiting(),Refused
            });
        }
    }
};
}
