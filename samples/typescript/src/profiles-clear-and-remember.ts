import { DiscovrClient } from "discovr";

export function sample(client: DiscovrClient, skipPicker: boolean) {
	// docs:start
	// Update "remember profile" from a Settings toggle without recreating the client
	client.setRememberProfile(skipPicker);

	// Returning to "Who's watching?" after hours in the background (without signing out)
	if (!client.getRememberProfile()) {
		client.clearProfile();
	}
	// docs:end
}
