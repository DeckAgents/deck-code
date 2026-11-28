#import "DeckSourceTextRun.h"
#import <React/RCTFabricComponentsPlugins.h>
#import "DeckSourceTextRunComponentDescriptor.h"
#import <react/renderer/components/DeckSourceTextSpec/Props.h>
#import <react/renderer/components/DeckSourceTextSpec/RCTComponentViewHelpers.h>

using namespace facebook::react;

@interface DeckSourceTextRun () <RCTDeckSourceTextRunViewProtocol>

@end

@implementation DeckSourceTextRun {
  NSString *_text;
}

+ (ComponentDescriptorProvider)componentDescriptorProvider {
  return concreteComponentDescriptorProvider<
      DeckSourceTextRunComponentDescriptor>();
}

- (instancetype)initWithFrame:(CGRect)frame {
  if (self = [super initWithFrame:frame]) {
    static const auto defaultProps =
        std::make_shared<const DeckSourceTextRunProps>();
    _props = defaultProps;
  }
  return self;
}

- (void)updateProps:(Props::Shared const &)props
           oldProps:(Props::Shared const &)oldProps {
  const auto &oldViewProps =
      *std::static_pointer_cast<DeckSourceTextRunProps const>(_props);
  const auto &newViewProps =
      *std::static_pointer_cast<DeckSourceTextRunProps const>(props);

  if (newViewProps.text != oldViewProps.text) {
    NSString *text = [NSString stringWithUTF8String:newViewProps.text.c_str()];
    _text = text;
  }

  [super updateProps:props oldProps:oldProps];
}

+ (BOOL)shouldBeRecycled {
  return NO;
}

Class<RCTComponentViewProtocol> DeckSourceTextRunCls(void) {
  return DeckSourceTextRun.class;
}

@end
