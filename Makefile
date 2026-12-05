ARCHS = arm64
TARGET = iphone:clang:latest:15.0
THEOS_PACKAGE_SCHEME = rootless

include $(THEOS)/makefiles/common.mk

TWEAK_NAME = FFHack
FFHack_FILES = Tweak.xm ff_game.cpp FFOverlay.mm
FFHack_CFLAGS = -fobjc-arc -std=c++17 -O2 -Wno-deprecated-declarations -Wno-error=deprecated-declarations -Wno-unused-variable -Wno-error=unused-variable
FFHack_CCFLAGS = -std=c++17 -O2 -Wno-deprecated-declarations -Wno-unused-variable -Wno-error=unused-variable
FFHack_FRAMEWORKS = UIKit QuartzCore Foundation
FFHack_LDFLAGS = -undefined dynamic_lookup

include $(THEOS_MAKE_PATH)/tweak.mk
