{ pkgs, ... }:
{
  packages = [
    pkgs.tailwindcss-language-server
    pkgs.typescript-language-server
    pkgs.vscode-langservers-extracted
  ];
  languages.go.enable = true;

  languages.javascript = {
    enable = true;
    npm.enable = true;
    npm.install.enable = true; # runs npm install in frontend/
    directory = "./frontend";
  };

  processes = {
    backend.exec = "cd backend && go run .";
    frontend.exec = "cd frontend && npm run dev";
  };

  scripts.build.exec = ''
    (cd backend && go vet ./... && go build -o bin/server .)
    (cd frontend && npm run build)
  '';
}
