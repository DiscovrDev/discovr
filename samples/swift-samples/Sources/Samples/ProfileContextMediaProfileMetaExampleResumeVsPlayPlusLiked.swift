// docs:start
import Discovr
// docs:end

// docs:start
struct PrimaryCTA {
	var label: String
	var progress: Double?
}

func primaryCTA(from state: TitleState) -> PrimaryCTA {
	guard let playback = state.playback else {
		return PrimaryCTA(label: "Play", progress: nil)
	}
	switch playback.status {
	case .upNext:
		let label: String
		if let season = playback.season, let episode = playback.episode {
			label = "Play S\(season), E\(episode)"
		} else {
			label = "Next Episode"
		}
		return PrimaryCTA(label: label, progress: nil)
	case .inProgress:
		return PrimaryCTA(label: "Resume", progress: playback.progress)
	}
}

func liked(_ state: TitleState) -> Bool {
	state.rating == .liked
}
// docs:end
