#import <React/RCTUIManager.h>
#import <React/RCTViewManager.h>

@interface DeckSourceTextManager : RCTViewManager
@end

@implementation DeckSourceTextManager

RCT_EXPORT_MODULE(DeckSourceText)

- (UIView *)view {
  return [[UIView alloc] init];
}

@end

@interface DeckSourceTextRunManager : RCTViewManager
@end

@implementation DeckSourceTextRunManager

RCT_EXPORT_MODULE(DeckSourceTextRun)

- (UIView *)view {
  return nil;
}

@end
