#include "ExchangeMode.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Components/AudioComponent.h"
#include "Components/SphereComponent.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "HAL/PlatformMisc.h"
#include "InputCoreTypes.h"
#include "Kismet/GameplayStatics.h"
#include "Materials/MaterialInterface.h"
#include "Misc/App.h"
#include "Misc/CommandLine.h"
#include "Misc/FileHelper.h"
#include "Misc/Parse.h"
#include "Misc/Paths.h"
#include "Modules/ModuleManager.h"
#include "PhysicalMaterials/PhysicalMaterial.h"
#include "ProceduralMeshComponent.h"
#include "Sound/SoundWaveProcedural.h"

IMPLEMENT_PRIMARY_GAME_MODULE(FDefaultGameModuleImpl, Garden, "Garden");

namespace {
FVector ToUE(Grove::Vec V) { return FVector(-V.Z,V.X,V.Y)*100.0; }
Grove::Vec Metres(FVector V) {
    return {float(V.Y*.01),float(V.Z*.01),float(-V.X*.01)};
}
FColor Paint(const Grove::Vertex& V,const FVector& N,const FVector& P,const FVector& Eye) {
    const float Key=float(FVector::DotProduct(N,FVector(-.38,-.56,.77).GetSafeNormal()));
    const float Light=.76f+.14f*(.5f+.5f*float(N.Z))+.21f*Key;
    const float Haze=1.f-FMath::Exp(-.00082f*FMath::Square(FMath::Max(0.f,float((Eye-P).Size())*.01f-3.f)));
    auto Channel=[&](float Pigment,float Far) {
        const float S=FMath::Clamp(FMath::Lerp(Pigment*Light+8.f,Far,Haze)/255.f,0.f,1.f);
        return S<=.04045f?S/12.92f:FMath::Pow((S+.055f)/1.055f,2.4f);
    };
    return FLinearColor(Channel(V.R,212),Channel(V.G,221),Channel(V.B,200)).ToFColor(false);
}
void ImpactSound(UWorld* World,FVector P) {
    constexpr int32 Rate=24000, Count=3120;
    USoundWaveProcedural* Wave=NewObject<USoundWaveProcedural>();
    Wave->SetSampleRate(Rate);
    Wave->NumChannels=1;
    Wave->Duration=float(Count)/Rate;
    TArray<int16> Samples;
    Samples.Reserve(Count);
    FRandomStream Rng(92);
    float Low=0;
    for(int32 I=0;I<Count;++I) {
        const float T=float(I)/Rate;
        Low+=.08f*(Rng.FRand()-.5f-Low);
        Samples.Add(int16(32767*(.35f*Low+.095f*FMath::Sin((780-1800*T)*T))*FMath::Exp(-36*T)));
    }
    Wave->QueueAudio(reinterpret_cast<const uint8*>(Samples.GetData()),Count*sizeof(int16));
    if(auto* Audio=UGameplayStatics::SpawnSoundAtLocation(World,Wave,P)) Audio->FadeOut(.18f,0.f);
}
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
        if(FParse::Param(FCommandLine::Get(),TEXT("GardenBenchmark")) && GetWorld()->WorldType!=EWorldType::PIE)
            FPlatformMisc::RequestExit(false);
        UE_LOG(LogTemp,Error,TEXT("Missing or invalid garden fixture: %s"),*File);
        return;
    }
    auto* World=GetWorld();
    Benchmark=FParse::Param(FCommandLine::Get(),TEXT("GardenBenchmark"));
    if(Benchmark && World->WorldType!=EWorldType::PIE) {
        FApp::SetFixedDeltaTime(1./Clip.Hz);
        FApp::SetUseFixedTimeStep(true);
    }
    Lens=World->SpawnActor<ACameraActor>();
    ShowView();
    auto* Patch=World->SpawnActor<AActor>();
    auto* Prop=World->SpawnActor<AActor>();
    auto* Surface=NewObject<UPhysicalMaterial>(this);
    Surface->Friction=.8f;
    Surface->Restitution=.17f;
    auto* Soil=NewObject<UPhysicalMaterial>(this);
    Soil->Friction=.5f;
    Soil->Restitution=0.f;
    Ball=NewObject<USphereComponent>(Prop);
    Prop->SetRootComponent(Ball);
    Ball->InitSphereRadius(Clip.Radius*100.f);
    Ball->SetCollisionProfileName(TEXT("PhysicsActor"));
    Ball->SetPhysMaterialOverride(Surface);
    Ball->SetNotifyRigidBodyCollision(true);
    Ball->OnComponentHit.AddDynamic(this,&AExchangeMode::Land);
    Ball->RegisterComponent();
    Ball->SetUseCCD(true);
    Ball->SetLinearDamping(0.f);
    Ball->SetAngularDamping(0.f);
    auto* Pigment=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Study/M_Garden.M_Garden"));
    if(!Pigment) Pigment=LoadObject<UMaterialInterface>(nullptr,
        TEXT("/Engine/EngineDebugMaterials/VertexColor.VertexColor"));
    if (!Pigment) UE_LOG(LogTemp,Warning,TEXT("Missing vertex colour material. See Content/Python/init_unreal.py"));
    Trial.Reset();
    Trial.Evaluate(Clip,Metres(Lens->GetActorLocation()),Trial.Support(Clip));
    for (int32 I=0;I<5;++I) {
        auto* MeshOwner=I==2?Prop:Patch;
        auto* Piece=NewObject<UProceduralMeshComponent>(MeshOwner);
        if (!MeshOwner->GetRootComponent()) MeshOwner->SetRootComponent(Piece);
        else Piece->SetupAttachment(MeshOwner->GetRootComponent());
        Piece->SetCollisionProfileName(I==0?TEXT("BlockAll"):TEXT("NoCollision"));
        Piece->bUseComplexAsSimpleCollision=true;
        if(I==0) Piece->SetPhysMaterialOverride(Soil);
        Piece->RegisterComponent();
        if (Pigment) Piece->SetMaterial(0,Pigment);
        Parts.Add(Piece);
        UpdatePart(I,true);
        if (!I) Piece->SetVisibility(false);
    }
    // A coloured dome keeps Entry's empty sky out of the garden.
    TArray<FVector> Dome;
    TArray<FColor> Sky;
    TArray<int32> Faces;
    for(int32 Row=0;Row<=10;++Row) for(int32 Col=0;Col<=40;++Col) {
        const float A=2*PI*Col/40, B=PI*(Row/10.f-.5f);
        Dome.Add(FVector(FMath::Cos(A)*FMath::Cos(B),FMath::Sin(A)*FMath::Cos(B),FMath::Sin(B))*8200);
        const float T=FMath::Clamp(FMath::Sin(B)*2.4f,0.f,1.f);
        Sky.Add(FMath::Lerp(FLinearColor(.72f,.75f,.56f),FLinearColor(.17f,.45f,.57f),T).ToFColor(false));
        if(Row<10 && Col<40) {
            int32 K=Row*41+Col;
            Faces.Append({K,K+1,K+41,K+41,K+1,K+42});
        }
    }
    Parts[1]->CreateMeshSection(1,Dome,Faces,TArray<FVector>(),TArray<FVector2D>(),Sky,TArray<FProcMeshTangent>(),false);
    if(Pigment) Parts[1]->SetMaterial(1,Pigment);
    Ready=true;
    RestartStudy(FParse::Param(FCommandLine::Get(),TEXT("GardenDecline")));
}

void AExchangeMode::UpdatePart(int32 Index,bool Create) {
    const auto& Mesh=Clip.Models[Index];
    const auto* Pose=Index>=3?Trial.Pose[Index-3]:nullptr;
    TArray<FVector> P,N;
    TArray<int32> Indices;
    TArray<FColor> Colors;
    TArray<FVector2D> UV;
    TArray<FProcMeshTangent> Tangents;
    const int32 Count=int32(Mesh.Points.size());
    P.Reserve(Count); N.Reserve(Count); Colors.Reserve(Count);
    const FVector Eye=Lens->GetActorLocation();
    for (const auto& V:Mesh.Points) {
        auto Point=ToUE(Grove::Skin(V,Pose,false));
        auto Normal=ToUE(Grove::Skin(V,Pose,true)).GetSafeNormal();
        P.Add(Point); N.Add(Normal);
        Colors.Add(Paint(V,Normal,Point,Eye));
    }
    if (Create) {
        Indices.Reserve(int32(Mesh.Indices.size()));
        for (auto Id: Mesh.Indices) Indices.Add(static_cast<int32>(Id));
        Parts[Index]->CreateMeshSection(0,P,Indices,N,UV,Colors,Tangents,Index==0);
    } else Parts[Index]->UpdateMeshSection(0,P,N,UV,Colors,Tangents);
}

void AExchangeMode::ShowView() {
    static const Grove::Vec Pos[]={{.24f,2.59f,3.37f},{-.35f,2.52f,1.46f},{.52f,2.85f,-3.53f},{-.21f,2.78f,1.85f}};
    static const Grove::Vec Aim[]={{-.15f,2.04f,.06f},{0,2.33f,.29f},{0,2.08f,.11f},{0,2.52f,.12f}};
    const auto Eye=ToUE(Pos[View]);
    Focus=ToUE(Aim[View]);
    Lens->SetActorLocationAndRotation(Eye,(Focus-Eye).Rotation());
    Lens->GetCameraComponent()->SetFieldOfView(View==0?59.21f:51.45f);
    Lens->GetCameraComponent()->SetAspectRatio(1.48f);
    Lens->GetCameraComponent()->bConstrainAspectRatio=true;
}
void AExchangeMode::Input(APlayerController* PC,float Dt) {
    if(PC->WasInputKeyJustPressed(EKeys::R)) RestartStudy();
    if(PC->WasInputKeyJustPressed(EKeys::N)) RestartStudy(true);
    if(PC->WasInputKeyJustPressed(EKeys::C)) {View=(View+1)%4; ShowView();}
    if(PC->WasInputKeyJustPressed(EKeys::P)) {
        if(Trial.Finished(Clip)) RestartStudy(Trial.Refused);
        else PauseStudy();
    }
    if(PC->WasInputKeyJustPressed(EKeys::SpaceBar)) {
        if(Trial.Finished(Clip)) RestartStudy();
        if(Trial.Paused) PauseStudy();
        Trial.Notice();
    }
    if(PC->WasInputKeyJustPressed(EKeys::B)) {
        if(Trial.Step>90) RestartStudy();
        Trial.ToggleBlock();
    }
    auto Off=Lens->GetActorLocation()-Focus;
    float X=0,Y=0;
    if(PC->IsInputKeyDown(EKeys::LeftMouseButton)) PC->GetInputMouseDelta(X,Y);
    const float Orbit=float(PC->IsInputKeyDown(EKeys::D))-float(PC->IsInputKeyDown(EKeys::A));
    const float Travel=float(PC->IsInputKeyDown(EKeys::S))-float(PC->IsInputKeyDown(EKeys::W));
    const float Wheel=float(PC->WasInputKeyJustPressed(EKeys::MouseScrollDown))-float(PC->WasInputKeyJustPressed(EKeys::MouseScrollUp));
    const double Radius=FMath::Clamp(Off.Size()+Travel*Dt*160.+Wheel*18.,45.,550.);
    auto Rot=Off.Rotation();
    Rot.Yaw+=Orbit*Dt*68.-X*.25;
    Rot.Pitch=FMath::Clamp(Rot.Pitch+Y*.25,-6.,75.);
    const auto Eye=Focus+Rot.Vector()*Radius;
    Lens->SetActorLocationAndRotation(Eye,(Focus-Eye).Rotation());
    if(!Trial.Paused) Trial.Observe(Metres(Eye));
}

void AExchangeMode::RestartStudy(bool Decline) {
    Trial.Reset(Decline);
    Remainder=0; Exported=false;
    Trace=TEXT("engine,step,owner,x,y,z,impact,refused,seconds,yaw0,yaw1\n");
    Ball->SetSimulatePhysics(false);
    Ball->SetWorldLocationAndRotation(ToUE(Trial.Support(Clip)),FRotator::ZeroRotator,
        false,nullptr,ETeleportType::TeleportPhysics);
    DrawPeople();
    Record();
}
void AExchangeMode::PauseStudy() {
    Trial.Paused=!Trial.Paused;
    if (!Trial.Released()) return;
    if (Trial.Paused) {
        SavedLinear=Ball->GetPhysicsLinearVelocity();
        SavedAngular=Ball->GetPhysicsAngularVelocityInRadians();
        Ball->SetSimulatePhysics(false);
    } else {
        Ball->SetSimulatePhysics(true);
        Ball->SetPhysicsLinearVelocity(SavedLinear);
        Ball->SetPhysicsAngularVelocityInRadians(SavedAngular);
    }
}
void AExchangeMode::Land(UPrimitiveComponent*,AActor*,UPrimitiveComponent* Other,FVector,const FHitResult& Hit) {
    if(!Ready || Other!=Parts[0].Get() || !Trial.Land()) return;
    ImpactSound(GetWorld(),Hit.ImpactPoint);
    UE_LOG(LogTemp,Display,TEXT("First ground contact at step %u"),Trial.Impact);
}
void AExchangeMode::DrawPeople() {
    Trial.Evaluate(Clip,Metres(Lens->GetActorLocation()),Metres(Ball->GetComponentLocation()));
    UpdatePart(3,false); UpdatePart(4,false);
}
void AExchangeMode::Record() {
    if(!Benchmark) return;
    auto P=Metres(Ball->GetComponentLocation());
    Trace+=FString::Printf(TEXT("Chaos,%u,%s,%.7f,%.7f,%.7f,%u,%d,%.6f,%.6f,%.6f\n"),
        Trial.Step,ANSI_TO_TCHAR(Grove::Label(Trial.Owner)),P.X,P.Y,P.Z,Trial.Impact,int(Trial.Refused),
        double(Trial.Clock)/Clip.Hz,Trial.Faces[0].Turn,Trial.Faces[1].Turn);
}
void AExchangeMode::Finish() {
    Exported=true;
    const FString File=FPaths::ProjectSavedDir()/(Trial.Refused?TEXT("GardenDecline.csv"):TEXT("GardenTrial.csv"));
    const bool Written=!Benchmark || FFileHelper::SaveStringToFile(Trace,*File,FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM);
    const bool Valid=Trial.Refused?Trial.Owner==Grove::Holder::Carrier:Trial.Impact>0;
    if(Written && Valid) UE_LOG(LogTemp,Display,TEXT("Garden trial complete, %u steps"),Trial.Step);
    else UE_LOG(LogTemp,Error,TEXT("Invalid handoff or missing contact. Report written: %d"),int(Written));
    PauseStudy();
    if(Benchmark && GetWorld()->WorldType!=EWorldType::PIE) FPlatformMisc::RequestExit(false);
}
void AExchangeMode::Tick(float Dt) {
    Super::Tick(Dt);
    if(!Ready || !GetWorld()->GetFirstPlayerController()) return;
    auto* PC=GetWorld()->GetFirstPlayerController();
    if(PC->GetViewTarget()!=Lens.Get()) {
        PC->bAutoManageActiveCameraTarget=false;
        PC->SetViewTarget(Lens);
    }
    if(!Benchmark) Input(PC,Dt);
    if(Trial.Paused || Exported) return;
    // Read the result of the previous Chaos step, after collision callbacks.
    if(Trial.Released()) {
        DrawPeople();
        Record();
        if(Trial.Finished(Clip)) { Finish(); return; }
    }
    Remainder+=Benchmark?1.:FMath::Min(double(Dt),.25)*Clip.Hz;
    bool Changed=false;
    while(Remainder>=1. && !Trial.Finished(Clip)) {
        Remainder-=1.;
        bool Release=Trial.Advance(Clip);
        if(Benchmark) Trial.BenchmarkCue();
        Changed=true;
        if(Release) {
            Ball->SetWorldLocation(ToUE(Clip.Frames[Clip.Drop-1].Fruit));
            Ball->SetSimulatePhysics(true);
            Ball->SetPhysicsLinearVelocity(FVector(-30,-61,-12));
            Ball->SetPhysicsAngularVelocityInRadians(FVector(5,-2,-1));
        }
    }
    if(Changed && !Trial.Released()) {
        Ball->SetWorldLocation(ToUE(Trial.Support(Clip)));
        DrawPeople();
        if(!Trial.Waiting()) Record();
        if(Trial.Finished(Clip)) Finish();
    }
}
