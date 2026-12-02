{
  description = "Dotyear: dev shell, and the web app as static SPA files";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-26.11";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs =
    {
      self,
      nixpkgs,
      flake-utils,
    }:
    flake-utils.lib.eachDefaultSystem (
      system:
      let
        pkgs = import nixpkgs {
          inherit system;
          config = {
            allowUnfree = true;
            android_sdk.accept_license = true;
          };
        };

        nodejs = pkgs.nodejs_22;
        pnpm = pkgs.pnpm_10.override { nodejs-slim = pkgs.nodejs-slim_22; };
        jdk = pkgs.jdk17;

        # Versions from react-native/gradle/libs.versions.toml (RN 0.81),
        # react-native-worklets (CMake) and libraries still on SDK 35 (e.g.
        # react-native-gesture-handler). Gradle can't download missing SDK
        # parts into the read-only store, so they must all be listed here.
        buildToolsVersion = "36.0.0";
        androidPkgs = pkgs.androidenv.composeAndroidPackages {
          platformVersions = [
            "36"
            "35"
          ];
          buildToolsVersions = [
            buildToolsVersion
            "35.0.0"
          ];
          includeNDK = true;
          ndkVersions = [ "27.1.12297006" ];
          cmakeVersions = [ "3.22.1" ];
          includeEmulator = false;
          includeSystemImages = false;
        };
        androidHome = "${androidPkgs.androidsdk}/libexec/android-sdk";

        # Static files of the web app (TanStack Start in SPA mode). Serve the
        # directory with any web server and fall back to index.html for
        # unknown paths.
        web = pkgs.stdenv.mkDerivation (finalAttrs: {
          pname = "dotyear-web";
          version = "0.1.0";
          src = ./.;

          nativeBuildInputs = [
            nodejs
            pnpm
            pkgs.pnpmConfigHook
          ];

          pnpmWorkspaces = [ "@dotyear/web..." ];
          pnpmDeps = pkgs.fetchPnpmDeps {
            inherit (finalAttrs) pname version src pnpmWorkspaces;
            inherit pnpm;
            fetcherVersion = 5;
            hash = "sha256-CXzgjATQ6GL+Oewf/dcxo/Ku8W1o6CAi+ndvnMxu9kM=";
          };

          buildPhase = ''
            runHook preBuild
            pnpm --filter=@dotyear/web build
            runHook postBuild
          '';

          installPhase = ''
            runHook preInstall
            cp -r apps/web/dist/client $out
            runHook postInstall
          '';
        });
      in
      {
        packages = {
          inherit web;
          default = web;
        };

        devShells.default = pkgs.mkShell {
          packages = [
            nodejs
            pnpm
            jdk
            androidPkgs.androidsdk
            pkgs.android-tools
            pkgs.actionlint
          ];

          ANDROID_HOME = androidHome;
          ANDROID_SDK_ROOT = androidHome;
          JAVA_HOME = jdk;
          # The aapt2 Gradle downloads from Maven doesn't run on NixOS; use the
          # one from the SDK instead.
          GRADLE_OPTS = "-Dorg.gradle.java.home=${jdk} -Dorg.gradle.project.android.aapt2FromMavenOverride=${androidHome}/build-tools/${buildToolsVersion}/aapt2";
        };
      }
    );
}
