# Pin of the Go image that builds the cross-check tools (go.mod in this
# directory) when no local Go is installed: build.sh reads the FROM line
# below and runs `go build` in it. Not built itself; it is a Dockerfile so
# Dependabot (docker, /tests/tools) keeps tag and digest current. CI
# uses actions/setup-go with the version from go.mod instead.

FROM golang:1.27.5-trixie@sha256:9e90ede802d84ae4c908cea5ebd9751386bd5c925d94e51c45b38844341e4e50 AS go
