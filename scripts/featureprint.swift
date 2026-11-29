// Compares a photo with reference photos using Apple's built-in image feature prints (macOS).
// Usage: featureprint <reference>...   with the photo on stdin.
// Prints {"<reference path>": distance}; smaller means more alike.
import Foundation
import Vision

func featurePrint(_ handler: VNImageRequestHandler) throws -> VNFeaturePrintObservation {
    let request = VNGenerateImageFeaturePrintRequest()
    try handler.perform([request])
    guard let result = request.results?.first else { throw CocoaError(.fileReadCorruptFile) }
    return result
}

let query = try featurePrint(VNImageRequestHandler(data: FileHandle.standardInput.readDataToEndOfFile()))

var distances: [String: Float] = [:]
for path in CommandLine.arguments.dropFirst() {
    // An unreadable reference is skipped, not fatal.
    guard let reference = try? featurePrint(VNImageRequestHandler(url: URL(fileURLWithPath: path))) else {
        FileHandle.standardError.write(Data("unreadable reference: \(path)\n".utf8))
        continue
    }
    var distance: Float = 0
    try query.computeDistance(&distance, to: reference)
    distances[path] = distance
}
print(String(data: try JSONSerialization.data(withJSONObject: distances), encoding: .utf8)!)
