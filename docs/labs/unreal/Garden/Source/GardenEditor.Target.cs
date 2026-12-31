using UnrealBuildTool;
public class GardenEditorTarget : TargetRules
{
    public GardenEditorTarget(TargetInfo target) : base(target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        ExtraModuleNames.Add("Garden");
    }
}
