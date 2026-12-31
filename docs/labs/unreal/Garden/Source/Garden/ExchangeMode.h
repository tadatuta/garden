#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "Study.h"
#include "ExchangeMode.generated.h"

class ACameraActor;
class UProceduralMeshComponent;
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
    int32 Step=0, View=0;
    float Remainder=0, Look=0, Call=0;
    bool Stopped=false, Blocked=false, Ready=false;
    FVector SavedLinear=FVector::ZeroVector, SavedAngular=FVector::ZeroVector;
    void UpdatePart(int32 Index, bool Create);
    void ShowView();
    void RestartStudy();
    void PauseStudy();
};
