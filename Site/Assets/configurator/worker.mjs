/*!
 * EnderStyle v1.0.0 worker
 * https://Galactic-Shrine.com/Project/EnderStyle
 * Copyright © ⋞Galactic-Shrine⋟ 2020-2026, Tous droits réservés.
 * Licensed under MIT (https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE)
 *
 * [EN] This file is part of the EnderStyle project developed by ⋞Galactic-Shrine⋟ and its community.
 * [FR] Ce fichier fait partie du projet EnderStyle développé par ⋞Galactic-Shrine⋟ et sa communauté.
 */
import * as Sass from "./vendor/sass.default.js";
import { compileSelection } from "./engine.mjs";
async function ReadJson(Name) {
    const Response = await fetch(new URL(Name, import.meta.url));
    if (!Response.ok) throw new Error("Could not load configurator input: " + Name);
    return Response.json();
}
const Inputs = Promise.all([ReadJson("manifest.json"), ReadJson("sass-sources.json")]);
self.addEventListener("message", async (Event) => {
    const { id: Id, configuration: Configuration } = Event.data ?? {};
    try {
        const [Manifest, Sources] = await Inputs;
        const Result = compileSelection(Sass, Manifest, Sources, Configuration);
        self.postMessage({
            id: Id,
            ok: true,
            compiler: Sass.info,
            ...Result,
        });
    } catch (ErrorValue) {
        self.postMessage({
            id: Id,
            ok: false,
            error: String(ErrorValue?.message ?? ErrorValue),
        });
    }
});
