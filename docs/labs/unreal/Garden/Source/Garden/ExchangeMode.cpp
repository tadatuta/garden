#include "ExchangeMode.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Components/SphereComponent.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "InputCoreTypes.h"
#include "Materials/MaterialInterface.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Modules/ModuleManager.h"
#include "ProceduralMeshComponent.h"

IMPLEMENT_PRIMARY_GAME_MODULE(FDefaultGameModuleImpl, Garden, "Garden");

namespace {
FVector ToUE(Grove::Vec V) { return FVector(-V.Z,V.X,V.Y)*100.0; }
}

AExchangeMode::AExchangeMode() {
    DefaultPawnClass=nullptr;
    PrimaryActorTick.bCanEverTick=true;
    PrimaryActorTick.bStartWithTickEnabled=true;
    PrimaryActorTick.TickGroup=TG_PrePhysics;
}

void AExchangeMode::BeginPlay() {
    Super::BeginPlay();
    TArray<uint8> Bytes;
    const FString File=FPaths::ProjectContentDir()/TEXT("Study/transfer.bin");
    if (!FFileHelper::LoadFileToArray(Bytes,*File) || !Clip.Load(Bytes.GetData(),Bytes.Num())) {
        UE_LOG(LogTemp,Error,TEXT("Missing or invalid garden fixture: %s"),*File);
        return;
    }
    auto* World=GetWorld();
    auto* Player=World->GetFirstPlayerController();
    if (!Player) return;
    Lens=World->SpawnActor<ACameraActor>();
    Player->bAutoManageActiveCameraTarget=false;
    ShowView();
    Player->SetViewTarget(Lens);
    auto* Patch=World->SpawnActor<AActor>();
    auto* Prop=World->SpawnActor<AActor>();
    Ball=NewObject<USphereComponent>(Prop);
    Prop->SetRootComponent(Ball);
    Ball->InitSphereRadius(Clip.Radius*100.f);
    Ball->SetCollisionProfileName(TEXT("PhysicsActor"));
    Ball->RegisterComponent();
    Ball->SetUseCCD(true);
    auto* Pigment=LoadObject<UMaterialInterface>(nullptr,
        TEXT("/Engine/EngineDebugMaterials/VertexColor.VertexColor"));
    if (!Pigment) UE_LOG(LogTemp,Warning,TEXT("Assign an unlit Vertex Color material for this engine build."));
    for (int32 I=0;I<5;++I) {
        auto* Owner=I==2?Prop:Patch;
        auto* Piece=NewObject<UProceduralMeshComponent>(Owner);
        if (!Owner->GetRootComponent()) Owner->SetRootComponent(Piece);
        else Piece->SetupAttachment(Owner->GetRootComponent());
        Piece->SetCollisionProfileName(I==0?TEXT("BlockAll"):TEXT("NoCollision"));
        Piece->bUseComplexAsSimpleCollision=true;
        Piece->RegisterComponent();
        if (Pigment) Piece->SetMaterial(0,Pigment);
        Parts.Add(Piece);
        UpdatePart(I,true);
        if (!I) Piece->SetVisibility(false);
    }
    Ready=true;
    RestartStudy();
}

void AExchangeMode::UpdatePart(int32 Index,bool Create) {
    const auto& Mesh=Clip.Models[Index];
    const auto& F=Clip.Frames[Step];
    TArray<FVector> P, N;
    TArray<int32> Indices;
    TArray<FColor> Colors;
    TArray<FVector2D> UV;
    TArray<FProcMeshTangent> Tangents;
    P.Reserve(Mesh.Points.size()); N.Reserve(Mesh.Points.size());
    Colors.Reserve(Mesh.Points.size());
    for (const auto& V:Mesh.Points) {
        auto Sample=[&](bool Normal) {
            if (Index<3) return Normal?V.N:V.P;
            auto A=Grove::Skin(V,F.Bones[0][Index-3],Normal);
            if (Look<=0.f) return A;
            return Grove::Blend(A,Grove::Skin(V,F.Bones[1][Index-3],Normal),Look);
        };
        P.Add(ToUE(Sample(false)));
        N.Add(ToUE(Sample(true)).GetSafeNormal());
        Colors.Add(FColor(V.R,V.G,V.B,255));
    }
    if (Create) {
        Indices.Reserve(Mesh.Indices.size());
        for (auto Id: Mesh.Indices) Indices.Add(static_cast<int32>(Id));
        Parts[Index]->CreateMeshSection(0,P,Indices,N,UV,Colors,Tangents,Index==0);
    } else Parts[Index]->UpdateMeshSection(0,P,N,UV,Colors,Tangents);
}

void AExchangeMode::ShowView() {
    static const Grove::Vec Pos[]={{.24f,2.59f,3.37f},{-.35f,2.52f,1.46f},{.52f,2.85f,-3.53f},{-.21f,2.78f,1.85f}};
    static const Grove::Vec Aim[]={{-.15f,2.04f,.06f},{0,2.33f,.29f},{0,2.08f,.11f},{0,2.52f,.12f}};
    const auto Eye=ToUE(Pos[View]);
    Lens->SetActorLocationAndRotation(Eye,(ToUE(Aim[View])-Eye).Rotation());
    Lens->GetCameraComponent()->SetFieldOfView(View==0?59.21f:51.45f);
    Lens->GetCameraComponent()->SetAspectRatio(1.48f);
    Lens->GetCameraComponent()->bConstrainAspectRatio=true;
}

void AExchangeMode::RestartStudy() {
    Stopped=Blocked=false;
    Step=0; Remainder=Look=Call=0;
    Ball->SetSimulatePhysics(false);
    Ball->SetWorldLocationAndRotation(ToUE(Clip.Frames[0].Fruit),FRotator::ZeroRotator,
        false,nullptr,ETeleportType::TeleportPhysics);
    UpdatePart(3,false); UpdatePart(4,false);
}

void AExchangeMode::PauseStudy() {
    Stopped=!Stopped;
    if (Step<int32(Clip.Drop)) return;
    if (Stopped) {
        SavedLinear=Ball->GetPhysicsLinearVelocity();
        SavedAngular=Ball->GetPhysicsAngularVelocityInRadians();
        Ball->SetSimulatePhysics(false);
    } else {
        Ball->SetSimulatePhysics(true);
        Ball->SetPhysicsLinearVelocity(SavedLinear);
        Ball->SetPhysicsAngularVelocityInRadians(SavedAngular);
    }
}

void AExchangeMode::Tick(float Dt) {
    Super::Tick(Dt);
    if (!Ready) return;
    auto* PC=GetWorld()->GetFirstPlayerController();
    if (!PC) return;
    if (PC->WasInputKeyJustPressed(EKeys::R)) RestartStudy();
    if (PC->WasInputKeyJustPressed(EKeys::Tab)) { View=(View+1)%4; ShowView(); }
    if (PC->WasInputKeyJustPressed(EKeys::SpaceBar)) Call=1.5f;
    if (PC->WasInputKeyJustPressed(EKeys::B)) {
        if (Step>90) RestartStudy();
        Blocked=!Blocked;
    }
    if (PC->WasInputKeyJustPressed(EKeys::P)) PauseStudy();
    if (Stopped || Step+1>=int32(Clip.Frames.size())) return;
    Call=FMath::Max(0.f,Call-Dt);
    const bool Waiting=Blocked && Step>=90;
    Look=FMath::FInterpConstantTo(Look,(Waiting||Call>0)?1.f:0.f,Dt,3.f);
    Remainder+=FMath::Min(Dt,.1f)*Clip.Hz;
    while (Remainder>=1.f && Step+1<int32(Clip.Frames.size())) {
        Remainder-=1.f;
        if (Blocked && Step>=90) continue;
        ++Step;
        if (Step==int32(Clip.Give)) UE_LOG(LogTemp,Display,TEXT("Fruit transferred at frame %d"),Step);
        if (Step<int32(Clip.Drop)) Ball->SetWorldLocation(ToUE(Clip.Frames[Step].Fruit));
        if (Step==int32(Clip.Drop)) {
            // Start Chaos at the last supported point. The reference trajectory
            // after frame 419 is used only by Blender and the comparison log.
            Ball->SetSimulatePhysics(true);
            Ball->SetPhysicsLinearVelocity(FVector(-30,-61,-12));
            Ball->SetPhysicsAngularVelocityInRadians(FVector(5,-2,-1));
        }
    }
    UpdatePart(3,false); UpdatePart(4,false);
    if (Step+1==int32(Clip.Frames.size())) {
        UE_LOG(LogTemp,Display,TEXT("Final fruit position (cm): %s | Rapier: %s"),
            *Ball->GetComponentLocation().ToString(),*ToUE(Clip.Frames.back().Fruit).ToString());
        PauseStudy();
    }
}
