# Pin of the Go image that builds the cross-check tools (go.mod in this
# directory) when no local Go is installed: build.sh reads the FROM line
# below and runs `go build` in it. Not built itself; it is a Dockerfile so
# Dependabot (docker, /tests/tools) keeps tag and digest current. CI
# uses actions/setup-go with the version from go.mod instead.

FROM golang:1.27.4-trixie@sha256:0265811751813d84b20ece57dc7af6c2f9832595c5e8dc3d138f05aca9f9bf28 AS go
