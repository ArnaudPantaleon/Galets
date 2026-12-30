"""Carry the sound of Music Assistant to the browser, through Home Assistant.

The music card can turn the browser into a player. Music Assistant only speaks
plain ws:// on the local network, which a page served over https cannot open:
this view relays the connection, for a signed-in user only.
"""

import asyncio
from http import HTTPStatus

from aiohttp import ClientError, WSMsgType, web
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.http import KEY_HASS, HomeAssistantView
from yarl import URL

# Port of the Sendspin server built into Music Assistant.
SENDSPIN_PORT = 8927


async def _relay(source, target) -> None:
    """Copy every message from one socket to the other until it closes."""
    async for message in source:
        if message.type is WSMsgType.TEXT:
            await target.send_str(message.data)
        elif message.type is WSMsgType.BINARY:
            await target.send_bytes(message.data)
        else:
            break


class SendspinView(HomeAssistantView):
    """Relay between a browser and the Sendspin server of Music Assistant."""

    url = "/api/galets/sendspin"
    name = "api:galets:sendspin"

    async def get(self, request: web.Request) -> web.StreamResponse:
        """Open the relay. The target comes from the integration, never the browser."""
        hass: HomeAssistant = request.app[KEY_HASS]
        entries = hass.config_entries.async_loaded_entries("music_assistant")
        if not entries:
            return self.json_message("Music Assistant missing", HTTPStatus.NOT_FOUND)
        target = URL.build(
            scheme="ws",
            host=URL(entries[0].data["url"]).host,
            port=SENDSPIN_PORT,
            path="/sendspin",
        )
        try:
            server = await async_get_clientsession(hass).ws_connect(
                target, max_msg_size=0
            )
        except (ClientError, TimeoutError):
            return self.json_message("Sendspin unreachable", HTTPStatus.BAD_GATEWAY)

        browser = web.WebSocketResponse(heartbeat=30)
        try:
            await browser.prepare(request)
            tasks = [
                asyncio.create_task(_relay(browser, server)),
                asyncio.create_task(_relay(server, browser)),
            ]
            try:
                await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
            finally:
                for task in tasks:
                    task.cancel()
                await asyncio.gather(*tasks, return_exceptions=True)
        finally:
            await server.close()
            await browser.close()
        return browser
