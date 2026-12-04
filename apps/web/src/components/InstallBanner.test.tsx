import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { listenForInstallPrompt, type BeforeInstallPromptEvent } from '@/lib/install';
import { INSTALL_DISMISSED_KEY, InstallBanner } from './InstallBanner';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15';

function setUserAgent(ua: string) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ua);
}

beforeAll(() => listenForInstallPrompt(window));
afterEach(() => vi.restoreAllMocks());

describe('InstallBanner', () => {
  it('stays hidden on browsers without an install prompt', () => {
    render(<InstallBanner />);
    expect(screen.queryByRole('complementary', { name: 'Install the app' })).toBeNull();
  });

  it('explains Add to Home Screen on iOS, and remembers dismissal', async () => {
    setUserAgent(IPHONE);
    const user = userEvent.setup();
    const { unmount } = render(<InstallBanner />);
    expect(screen.getByText(/Tap Share, then “Add to Home Screen”/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Hide this suggestion' }));
    expect(screen.queryByText(/Add to Home Screen/)).toBeNull();
    expect(localStorage.getItem(INSTALL_DISMISSED_KEY)).toBe('1');
    unmount();
    render(<InstallBanner />);
    expect(screen.queryByText(/Add to Home Screen/)).toBeNull();
  });

  it('offers an Install button when the browser allows it', async () => {
    const user = userEvent.setup();
    render(<InstallBanner />);
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: vi.fn(async () => {}),
      userChoice: Promise.resolve({ outcome: 'accepted' as const }),
    }) as BeforeInstallPromptEvent;
    act(() => {
      window.dispatchEvent(event);
    });
    await user.click(screen.getByRole('button', { name: 'Install' }));
    expect(event.prompt).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button', { name: 'Install' })).toBeNull();
  });
});
