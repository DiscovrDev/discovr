// UserJot Widget SDK v3 Loader
window.uj ||= new Proxy(
	{},
	{
		get: (_, p) =>
			p === "then"
				? 0
				: (...a) => {
						(window.$ujq ||= []).push([p, ...a]);
					},
	},
);
document.head.appendChild(
	Object.assign(document.createElement("script"), {
		src: "https://cdn.userjot.com/sdk/v3/uj.js",
		type: "module",
		async: true,
	}),
);

// UserJot Widget Configuration
window.uj.init("cmhml6795035j15o8mia3w8zw", {
	widget: {
		position: "right",
		theme: "auto",
		launcher: true,
	},
});
