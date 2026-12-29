import custom_components  # noqa: F401  (ours, before the one of the test package)
import pytest


@pytest.fixture(autouse=True)
def _custom(enable_custom_integrations):
    yield
