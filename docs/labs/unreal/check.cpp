// Stand-alone test of the reader and the CPU skinning used by ExchangeMode.
#include "Garden/Source/Garden/Study.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>

int main(int argc, char** argv) {
    assert(argc==2);
    std::ifstream stream(argv[1],std::ios::binary);
    std::vector<char> input{std::istreambuf_iterator<char>(stream),{}};
    Grove::Study study;
    assert(input.size()>24);
    assert(!study.Load(input.data(),input.size()-1));
    assert(study.Load(input.data(),input.size()));
    assert(study.Give==219 && study.Drop==420 && study.Frames.size()==571);
    auto& handoff=study.Frames[study.Give];
    assert(std::abs(handoff.Fruit.Y-2.394f)<1e-5f);
    assert(study.Frames.back().Fruit.Y<1.25f);
    for (auto& frame:study.Frames) {
        for (auto& track:frame.Bones) for (auto& person:track)
            for (auto& joint:person) for (auto& row:joint.Row)
                for (auto x:row) assert(std::isfinite(x));
    }
    for (int i=0;i<2;++i) {
        float nearest=1.f;
        for (auto& vertex:study.Models[i+3].Points) {
            auto p=Grove::Skin(vertex,handoff.Bones[0][i],false);
            auto v=Grove::Skin(vertex,handoff.Bones[1][i],false);
            assert(std::isfinite(p.X+p.Y+p.Z+v.X+v.Y+v.Z));
            auto f=handoff.Fruit;
            auto delta=std::hypot(p.X-f.X,p.Y-f.Y,p.Z-f.Z)-study.Radius;
            if(delta<nearest)nearest=delta;
        }
        std::cout<<"Hand "<<i<<" signed distance (mm) "<<nearest*1000<<"\n";
        assert(std::abs(nearest)<.0001f);
    }
    std::cout<<study.Frames.size()<<" frames, "<<study.Hz<<" Hz, 2 tracks, 5 meshes\n";
}
