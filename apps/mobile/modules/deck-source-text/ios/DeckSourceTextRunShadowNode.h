#pragma once

#include <react/renderer/components/DeckSourceTextSpec/EventEmitters.h>
#include <react/renderer/components/DeckSourceTextSpec/Props.h>
#include <react/renderer/components/DeckSourceTextSpec/States.h>
#include <react/renderer/components/view/ConcreteViewShadowNode.h>

namespace facebook::react {
extern const char DeckSourceTextRunComponentName[];

using DeckSourceTextRunShadowNode =
    ConcreteViewShadowNode<DeckSourceTextRunComponentName, DeckSourceTextRunProps,
                           DeckSourceTextRunEventEmitter, DeckSourceTextRunState>;
} // namespace facebook::react
