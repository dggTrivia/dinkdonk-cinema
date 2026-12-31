"""Click the actual isolated dashboard and check that it stays silent and read-only."""

import asyncio
from copy import deepcopy

from isolation import Room, Lease, check_movie, LAB, EVIDENCE, validate_workspace
from sandbox_target import preflight
from portable_music import _plain, _write_json
from music_sync import logic_report, scan


async def main():
    validate_workspace()
    check_movie()
    info = preflight("next")
    room = Room(info["build"], "next")
    out = EVIDENCE / "music-sync" / "panel" / room.id
    out.mkdir(parents=True)
    print(out, flush=True)
    receipt = _plain(LAB / ".private/music-status.json")
    with Lease("gpu", room.id, room.build) as gpu:
        room.gpu = gpu
        async with room, room.browser("quick", False) as context:
            saved = receipt.read_bytes() if receipt.is_file() else None
            original, _, _ = scan(LAB, {}, logic=logic_report(LAB, out))
            page = await context.new_page()
            errors = []
            page.on("pageerror", lambda ex: errors.append(str(ex)))
            requests = []
            page.on(
                "request",
                lambda r: requests.append((r.method, r.url.split(room.base)[-1])),
            )
            await page.add_init_script(
                """window.playCount=0;const playMedia=HTMLMediaElement.prototype.play;
                HTMLMediaElement.prototype.play=function(...args){window.playCount++;return playMedia.apply(this,args)};"""
            )
            await page.goto(room.base + "/control.html", wait_until="domcontentloaded")

            async def open_panel():
                await page.locator("#pg-auditorium").click(timeout=8000)
                await page.locator("#music-check").wait_for(timeout=8000)
                assert not await page.locator("#music-details").is_visible()

            async def click():
                before = await page.locator("#sp-pick").input_value()
                start = len(requests)
                async with page.expect_response("**/ctl/music-status") as wait:
                    await page.locator("#music-check").click(timeout=6000)
                response = await wait.value
                await page.wait_for_function(
                    "!document.querySelector('#music-check').disabled"
                )
                assert before == await page.locator("#sp-pick").input_value()
                assert not any(
                    "/ctl/cmd" in url
                    or "/lab-music" in url
                    or "/special-events/" in url
                    and "cover" not in url
                    for _, url in requests[start:]
                )
                assert not await page.evaluate("window.playCount")
                return response

            _write_json(receipt, original)
            baseline = receipt.read_bytes()
            try:
                await open_panel()
                assert not any("/ctl/music-status" in url for _, url in requests)
                api = context.request
                assert (await api.get(room.base + "/ctl/music-status")).status == 403
                assert (
                    await api.get(
                        room.base + "/ctl/music-status",
                        headers={"X-Music-Check": "1", "Origin": "https://example.org"},
                    )
                ).status == 403
                assert (
                    await api.get(room.base + "/.private/music-status.json")
                ).status == 404
                data = await (await click()).json()
                assert data["count"] == len(original["media"])
                assert data["matched"] == list(original["media"].values()).count("matched")
                assert [row["name"] for row in data["events"]] == [
                    row["name"] for row in original["events"]
                ]
                for received, expected in zip(data["events"], original["events"], strict=True):
                    stale = any(
                        original["media"][path] != "matched" for path in expected["files"]
                    ) or any(not original["hashes"][path] for path in expected["inputs"])
                    assert received["timing"] == ("stale" if stale else expected["timing"])
                    assert received["rules"] == (not stale and expected["logic"] == "passed")
                rules = sum(e["rules"] for e in data["events"] if not e["effects"])
                total = sum(not e["effects"] for e in data["events"])
                assert f"{rules}/{total} cue rules passed" in await page.locator(
                    "#music-summary"
                ).inner_text()
                assert await page.locator("#kiss-music").is_checked()
                assert await page.locator("#music-rows > div").count() == (
                    1 + len(data["events"]) + len(data["otherIssues"])
                )
                if not await page.locator("#music-rows").is_visible():
                    await page.locator("#music-details summary").click()
                await page.locator("#music-health").screenshot(path=out / "panel.png")
                await page.locator("#sp-next").click(timeout=5000)
                assert (await click()).status == 200
                assert receipt.read_bytes() == baseline
                await page.reload(wait_until="domcontentloaded")
                await open_panel()
                await page.set_viewport_size(dict(width=420, height=850))
                altered = deepcopy(original)
                first = next(event for event in altered["events"] if event["files"])
                file = first["files"][0]
                matched = original["media"][file] == "matched"
                altered["hashes"][file] = "0" * 64
                nope = next(event for event in altered["events"] if event["id"] == "nope")
                altered["hashes"]["special-events/nope/event.js"] = "0" * 64
                # Use a sentinel timing so a receipt with missing media still tests stale handling.
                nope["timing"] = "untested"
                _write_json(receipt, altered)
                bad = await (await click()).json()
                assert bad["matched"] == data["matched"] - int(matched)
                assert next(e for e in bad["events"] if e["name"] == first["name"])["issues"]
                assert next(e for e in bad["events"] if e["name"] == nope["name"])["timing"] == "stale"
                assert await page.locator("#music-health").evaluate(
                    "el=>el.scrollWidth<=el.clientWidth+1"
                )
                await page.locator("#music-health").screenshot(
                    path=out / "changed-mobile.png"
                )
                alternate = deepcopy(original)
                alternate["hashes"]["shared/lab-theme.webm"] = "0" * 64
                _write_json(receipt, alternate)
                other = await (await click()).json()
                assert any("lab-theme.webm" in issue for issue in other["otherIssues"])
                _write_json(receipt, {})
                assert (await click()).status == 503
                assert (
                    "unavailable" in await page.locator("#music-summary").inner_text()
                )
                assert not await page.locator("#music-details").is_visible()
                assert not errors, errors
                _write_json(
                    out / "checks.json",
                    dict(build=room.build, received=data, changed=bad, errors=errors),
                )
            finally:
                if saved is None:
                    receipt.unlink(missing_ok=True)
                else:
                    temp = receipt.with_name(f"{receipt.name}.{room.id}.tmp")
                    temp.write_bytes(saved)
                    temp.replace(receipt)


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except (OSError, ValueError, RuntimeError) as error:
        raise SystemExit("Music panel: " + str(error)) from None
