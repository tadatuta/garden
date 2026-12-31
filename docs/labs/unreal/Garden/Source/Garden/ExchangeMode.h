#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "Trial.h"
#include "ExchangeMode.generated.h"

class ACameraActor;
class UProceduralMeshComponent;
class UPrimitiveComponent;
class USphereComponent;

UCLASS()
class GARDEN_API AExchangeMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AExchangeMode();
    virtual void BeginPlay() override;
    virtual void Tick(float DeltaSeconds) override;
private:
    UPROPERTY() TArray<TObjectPtr<UProceduralMeshComponent>> Parts;
    UPROPERTY() TObjectPtr<USphereComponent> Ball;
    UPROPERTY() TObjectPtr<ACameraActor> Lens;
    Grove::Study Clip;
    Grove::Trial Trial;
    int32 View=0;
    double Remainder=0;
    bool Ready=false, Benchmark=false, Exported=false;
    FVector SavedLinear=FVector::ZeroVector, SavedAngular=FVector::ZeroVector;
    FVector Focus=FVector::ZeroVector;
    FString Trace;
    void UpdatePart(int32 Index,bool Create);
    void ShowView();
    void Input(APlayerController* Player,float Dt);
    void RestartStudy(bool Decline=false);
    void PauseStudy();
    void DrawPeople();
    void Record();
    void Finish();
    UFUNCTION()
    void Land(UPrimitiveComponent* Component,AActor* OtherActor,UPrimitiveComponent* Other,
              FVector NormalImpulse,const FHitResult& Hit);
};
