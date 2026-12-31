using UnrealBuildTool;
public class GardenTarget : TargetRules
{
    public GardenTarget(TargetInfo target) : base(target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        ExtraModuleNames.Add("Garden");
    }
}
