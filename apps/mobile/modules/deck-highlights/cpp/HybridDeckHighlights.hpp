#pragma once

#include "HybridDeckHighlightsSpec.hpp"

namespace margelo::nitro::deckhighlights {

class HybridDeckHighlights : public HybridDeckHighlightsSpec {
public:
  HybridDeckHighlights() : HybridObject(TAG) {}

  std::optional<std::shared_ptr<ArrayBuffer>> tokenize(SourceText source,
                                                       double language) override;
};

} // namespace margelo::nitro::deckhighlights
