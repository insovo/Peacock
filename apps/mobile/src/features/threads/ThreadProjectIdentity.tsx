import {
  compactThreadModelHistory,
  resolveThreadModelBrand,
  usesThreadModelIcons,
} from "@peacock/client-runtime/state/models";
import type { EnvironmentProject } from "@peacock/client-runtime/state/shell";
import type { ThreadModelIdentity } from "@peacock/contracts";
import { Image, type ImageSource } from "expo-image";
import { View } from "react-native";
import { withUniwind } from "uniwind";

import { ProjectFavicon } from "../../components/ProjectFavicon";
import { ProviderIcon } from "../../components/ProviderIcon";
import { SymbolView } from "../../components/ui/AppSymbol";
import { AppText as Text } from "../../components/ui/AppText";
import { cn } from "../../lib/cn";

type ModelBrand = NonNullable<ReturnType<typeof resolveThreadModelBrand>>;

const ModelImage = withUniwind(Image, {
  tintColor: { fromClassName: "tintColorClassName", styleProperty: "accentColor" },
});

const modelProviderIcons: Partial<Record<ModelBrand, string>> = {
  openai: "codex",
  anthropic: "claudeAgent",
  xai: "grok",
  cursor: "cursor",
};

const modelImages: Partial<Record<ModelBrand, ImageSource | number>> = {
  google: require("../../../../web/src/themes/provider-icons/gemini.svg"),
  deepseek: require("../../../../web/src/themes/provider-icons/deepseek.svg"),
  qwen: require("../../../../web/src/themes/provider-icons/qwen.svg"),
  moonshotai: require("../../../../web/src/themes/provider-icons/kimi.svg"),
  minimax: require("../../../../web/src/themes/provider-icons/minimax.svg"),
  zai: require("../../../../web/src/themes/provider-icons/zhipu.svg"),
  mistral: require("../../../../web/src/themes/provider-icons/mistral.svg"),
  meta: require("../../../../web/src/themes/provider-icons/meta.svg"),
  cohere: require("../../../../web/src/themes/provider-icons/cohere.svg"),
  nvidia: require("../../../../web/src/themes/provider-icons/nvidia.svg"),
};

function ModelGlyph({ model, size }: { readonly model: string; readonly size: number }) {
  const brand = resolveThreadModelBrand(model);
  const provider = brand && modelProviderIcons[brand];
  const image = brand && modelImages[brand];
  if (provider) return <ProviderIcon provider={provider} size={size} />;
  if (image) {
    return (
      <ModelImage
        source={image}
        style={{ width: size, height: size }}
        tintColorClassName="accent-foreground"
        contentFit="contain"
      />
    );
  }
  return <SymbolView name="brain" size={size} tintColorClassName="accent-foreground-muted" />;
}

export function ThreadProjectIdentity({
  project,
  models,
  size,
  nameClassName,
}: {
  readonly project: EnvironmentProject | null;
  readonly models: ReadonlyArray<ThreadModelIdentity>;
  readonly size: number;
  readonly nameClassName?: string;
}) {
  const showModelIcons = usesThreadModelIcons(project);
  const visible = nameClassName ? models : compactThreadModelHistory(models);
  const iconSize = size * 0.65;
  return (
    <View className="min-w-0 flex-row items-center gap-1.5">
      {project && nameClassName ? (
        <Text className={cn("min-w-0 shrink text-xs", nameClassName)} numberOfLines={1}>
          {project.title}
        </Text>
      ) : null}
      {project && !showModelIcons ? (
        <ProjectFavicon
          environmentId={project.environmentId}
          faviconPath={project.faviconPath}
          projectIcon={project.projectIcon}
          projectTitle={project.title}
          workspaceRoot={project.workspaceRoot}
          size={size}
        />
      ) : visible.length === 0 ? (
        <SymbolView name="brain" size={size} tintColorClassName="accent-foreground-muted" />
      ) : (
        <View
          className={cn(
            "flex-row items-center",
            nameClassName ? "min-w-0 shrink flex-wrap" : "shrink-0",
          )}
          accessibilityLabel={models.map(({ model }) => model).join(", ")}
          accessibilityRole="image"
        >
          {visible.map(({ instanceId, model }, index) => (
            <View
              key={JSON.stringify([instanceId, model])}
              className={cn(
                "items-center justify-center rounded-full border border-card bg-screen",
                index > 0 && "-ml-1",
              )}
              style={{ width: size, height: size }}
            >
              <ModelGlyph model={model} size={iconSize} />
            </View>
          ))}
          {models.length > visible.length ? (
            <View
              className="-ml-1 items-center justify-center rounded-full border border-card bg-screen px-1"
              style={{ minWidth: size, height: size }}
            >
              <Text className="text-2xs text-foreground-muted">
                +{models.length - visible.length}
              </Text>
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
}
