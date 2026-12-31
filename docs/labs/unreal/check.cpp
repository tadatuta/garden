// Native trial, including the same event handling and face rig as ExchangeMode.
// Physics input in this test is a fixture, never a measurement of Chaos.
#include "Garden/Source/Garden/Trial.h"
#ifdef NDEBUG
#undef NDEBUG
#endif
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>

using namespace Grove;
int main(int argc,char** argv) {
    assert(argc==2 || argc==3);
    std::ifstream Stream(argv[1],std::ios::binary);
    std::vector<char> Data{std::istreambuf_iterator<char>(Stream),{}};
    Study S;
    assert(Data.size()>24);
    assert(!S.Load(Data.data(),Data.size()-1));
    assert(S.Load(Data.data(),Data.size()));
    assert(S.Give==219 && S.Drop==420 && S.Frames.size()==571);
    const Vec Eye{.24f,2.59f,3.37f};
    auto& F=S.Frames[S.Give];
    for(int I=0;I<2;++I){
        float D=HandGap(S,F,0,I);
        std::cout<<"Hand "<<I<<" signed distance (mm) "<<D*1000<<"\n";
        assert(std::abs(D)<.0001f);
    }
    assert(HandGap(S,F,1,1)>.03f);
    Trial A;
    A.Reset();
    A.ToggleBlock();
    for(int I=0;I<180;++I) A.Advance(S);
    assert(A.Waiting() && A.Step==90 && A.Clock==180);
    A.Evaluate(S,Eye,A.Support(S));
    float Turn=A.Faces[0].Turn;
    A.Evaluate(S,{.24f,2.59f,-3},A.Support(S));
    assert(std::abs(Turn-A.Faces[0].Turn)>.6f);
    A.ToggleBlock();
    A.Advance(S);
    assert(A.Step==91 && A.Owner==Holder::Carrier);
    A.Observe({.2f,2.5f,.99f});
    assert(A.Near && A.Call==int(A.Clock));
    A.Reset();
    A.Notice();
    for(int I=0;I<10;++I) A.Advance(S);
    A.Evaluate(S,Eye,A.Support(S));
    assert(A.Faces[0].Surprise>.3f && A.Faces[1].Surprise==0);
    // Export the non-physics prefix for independent comparison of the two
    // controllers. Stop before a physics solver would be required.
    if(argc==3) {
        std::ofstream Out(argv[2]);
        Out.precision(9);
        for(bool Decline : {false,true}) {
            A.Reset(Decline);
            while(Decline || A.Step<S.Drop) {
                A.BenchmarkCue();
                A.Evaluate(S,Eye,A.Support(S));
                Out<<Decline<<' '<<A.Step<<' '<<Label(A.Owner)<<' '
                   <<A.Faces[0].Turn<<' '<<A.Faces[1].Turn<<'\n';
                if(A.Finished(S)) break;
                A.Advance(S);
            }
        }
        assert(Out.good());
    }
    // A missing receiver must fail the actual distance test, even when
    // the player did not explicitly request the refusal variation.
    auto Original=F.Bones[0][1][18];
    auto OriginalDigits=F.Bones[0][1][26];
    F.Bones[0][1][18].Row[0][3]+=.2f;
    F.Bones[0][1][26].Row[0][3]+=.2f;
    A.Reset();
    while(!A.Finished(S)) assert(!A.Advance(S));
    assert(A.Refused && A.Owner==Holder::Carrier);
    F.Bones[0][1][18]=Original;
    F.Bones[0][1][26]=OriginalDigits;
    float MaxError=0;
    for(int Cycle=0;Cycle<110;++Cycle) {
        bool Miss=Cycle>=100;
        A.Reset(Miss);
        int Released=0, Landed=0;
        const U32 Hit=Cycle==0?445:437+Cycle%29;
        while(!A.Finished(S)){
            if(A.Step==U32(120+Cycle*3)){
                A.Paused=true;
                auto Was=A.Step;
                for(int J=0;J<90;J++)assert(!A.Advance(S));
                assert(A.Step==Was && !A.Land());
                A.Paused=false;
            }
            if(A.Advance(S))++Released;
            if(A.Step==Hit){
                if(A.Land())++Landed;
                assert(!A.Land());
            }
            auto Expected=(Miss||A.Step<S.Give)?Holder::Carrier:
                A.Step<S.Drop?Holder::Visitor:A.Step<Hit?Holder::Air:Holder::Ground;
            assert(A.Owner==Expected);
            Vec Fruit=A.Released()?S.Frames[A.Step].Fruit:A.Support(S);
            A.Evaluate(S,Eye,Fruit);
            if(A.Step==Hit+12)assert(Miss?A.Faces[1].Recoil==0:A.Faces[1].Recoil>.9f);
            if(Cycle==0 || Cycle==100){
                // Compare the JS-authored reference with the C++ runtime.
                auto& Reference=S.Frames[A.Step].Bones[Miss?1:0];
                for(int I=0;I<2;++I)for(int J=3;J<=12;++J){
                    for(Vec P: {Origin(S.Faces[I].Basis),Vec{.1f,.2f,0},Vec{-.2f,0,.1f}}) {
                        const auto Actual=A.Pose[I][J].Apply(P,1);
                        const auto Ref=Reference[I][J].Apply(P,1);
                        MaxError=std::max(MaxError,Distance(Actual,Ref));
                    }
                }
            }
        }
        assert(Released==!Miss && Landed==!Miss);
    }
    std::cout<<"Maximum facial transform error (mm) "<<MaxError*1000<<std::endl;
    assert(MaxError<.0001f);
    std::cout<<"100 exchanges, 10 refusals, displaced hand, pauses, late impact, gaze and obstruction OK\n";
}
