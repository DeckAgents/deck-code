#pragma once

#include "DeckSourceTextRunShadowNode.h"

#include <react/renderer/componentregistry/ComponentDescriptorProviderRegistry.h>
#include <react/renderer/core/ConcreteComponentDescriptor.h>

namespace facebook::react {
using DeckSourceTextRunComponentDescriptor =
    ConcreteComponentDescriptor<DeckSourceTextRunShadowNode>;

void DeckSourceTextRunSpec_registerComponentDescriptorsFromCodegen(
    std::shared_ptr<const ComponentDescriptorProviderRegistry> registry);
} // namespace facebook::react
