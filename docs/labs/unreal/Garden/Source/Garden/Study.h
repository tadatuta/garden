#pragma once
#include <cmath>
#include <cstdint>
#include <cstring>
#include <vector>

// Fixed little-endian fixture. Each joint is a 3 x 4 affine matrix in metres.
// The two tracks hold the exchange and the withdrawn hand in the same space.
namespace Grove {
using U32 = std::uint32_t;
struct Vec { float X, Y, Z; };
struct Vertex {
    Vec P, N;
    std::uint8_t R, G, B, Alpha, First, Second, Weight, Pad;
};
struct Mesh {
    std::vector<Vertex> Points;
    std::vector<U32> Indices;
};
struct Joint {
    float Row[3][4];
    Vec Apply(Vec V, float W) const {
        auto Dot = [V, W](const float* R) {
            return V.X*R[0] + V.Y*R[1] + V.Z*R[2] + W*R[3];
        };
        return {Dot(Row[0]), Dot(Row[1]), Dot(Row[2])};
    }
};
struct FaceBind {
    Joint Basis;
    float Height, EyeLine;
};
struct Frame {
    Vec Fruit;
    float Spin[4];
    Vec Retained;
    Joint Bones[2][2][27];
};
static_assert(sizeof(Vertex)==32 && sizeof(Frame)==1306*4 && sizeof(FaceBind)==56);
inline Vec Blend(Vec A, Vec B, float F) {
    return {A.X+(B.X-A.X)*F, A.Y+(B.Y-A.Y)*F, A.Z+(B.Z-A.Z)*F};
}
inline Vec Skin(const Vertex& V, const Joint* Pose, bool Normal) {
    if (!Pose) return Normal ? V.N : V.P;
    auto Sample = [&](int J) { return Pose[J].Apply(Normal?V.N:V.P, Normal?0.f:1.f); };
    return Blend(Sample(V.First), Sample(V.Second), V.Weight/255.f);
}
struct Study {
    Mesh Models[5];
    FaceBind Faces[2];
    std::vector<Frame> Frames;
    U32 Hz=0, Give=0, Drop=0;
    float Radius=0;
    bool Load(const void* Data, size_t Length) {
        auto P=static_cast<const std::uint8_t*>(Data);
        auto Read = [&](void* Dest, size_t Bytes) {
            if (Bytes>Length) return false;
            std::memcpy(Dest,P,Bytes); P+=Bytes; Length-=Bytes; return true;
        };
        char Tag[4];
        U32 Count;
        if (!Read(Tag,4) || std::memcmp(Tag,"HRT2",4) || !Read(&Count,4) ||
            !Read(&Hz,4) || !Read(&Give,4) || !Read(&Drop,4) || !Read(&Radius,4) ||
            Hz!=60 || Give==0 || Give>=Drop || Drop>=Count || Count>3600 ||
            !(Radius>0 && Radius<1)) return false;
        if (!Read(Faces,sizeof(Faces))) return false;
        for (Mesh& M : Models) {
            U32 N, I;
            if (!Read(&N,4) || !Read(&I,4) || !N || !I || I%3 || N>2000000 || I>12000000 ||
                N*sizeof(Vertex)+I*sizeof(U32)>Length) return false;
            M.Points.resize(N); M.Indices.resize(I);
            if (!Read(M.Points.data(),N*sizeof(Vertex)) || !Read(M.Indices.data(),I*sizeof(U32))) return false;
            for (auto Index : M.Indices) if (Index>=N) return false;
            for (const auto& V : M.Points) if (V.First>=27 || V.Second>=27) return false;
        }
        Frames.resize(Count);
        return Read(Frames.data(),Count*sizeof(Frame)) && !Length;
    }
};
}
