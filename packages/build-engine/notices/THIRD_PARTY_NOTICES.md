# Native export third-party notices

Pinned upstream license files (verbatim):

- free-audio/clap at 195b42a004144fab0b3cf95e9c067187d15365b7: CLAP-LICENSE.txt
- steinbergmedia/vst3sdk at 9fad9770f2ae8542ab1a548a68c1ad1ac690abe0: VST3-SDK-LICENSE.txt
- apple/AudioUnitSDK at bd98b31feff57a15989fcfab4cd86dc63382b1ac: AudioUnitSDK-LICENSE.txt

Miniaudio v0.11.23 (2025-09-11), David Reid: the complete vendored native/vendor/miniaudio/miniaudio.h contains both the Public Domain (Unlicense) and MIT No Attribution (MIT-0) license alternatives at its end. Preserve the complete header.

These notices do not replace notices required by any subsequently acquired SDK or its dependencies. Existing export-time SDK notice copying remains in force.


### CHIPDIP modification of Steinberg AU wrapper (VST3 SDK 3.8.0)
- Upstream file: `public.sdk/source/vst/auwrapper/auwrapper.mm`, SDK 9fad9770f2ae8542ab1a548a68c1ad1ac690abe0, public.sdk a3911a4615dabbfdfd9d181ee26b05c70c289a95.
- Modification: CHIPDIP's trusted `native/export/auv2/Bundle.cmake` generates a build-directory-only `chipdip-auwrapper.mm` with one fixed change: propagate IComponent::setState rejection as kAudioUnitErr_InvalidPropertyValue before controller/bypass synchronization. No modification of the pinned checkout.
- Original SHA-256: `5da841fd9447a793c2eb311135a1364449931fb3caaf0bd71377e39a0aae6fa9`. Corrected output SHA-256: `385869b6e116ee5a664cec03932d803b5888aab687dcd1f2d046806a2bd3a1c0`. Both must match; the written file is checked as well.
- Steinberg Media Technologies GmbH copyright (2025); pinned SDK is MIT licensed. Preserve the upstream copyright and full MIT permission/warranty notice (VST3-SDK-LICENSE.txt) with redistribution of the modified source or substantial portions/binaries. This is a CHIPDIP modification, not endorsed by Steinberg.
