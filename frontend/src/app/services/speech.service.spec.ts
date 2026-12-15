import { SpeechService } from './speech.service';

class TestUtterance {
  public lang = '';
  public rate = 1;
  public pitch = 1;
  public voice: SpeechSynthesisVoice | null = null;
  public onerror: ((event: SpeechSynthesisErrorEvent) => void) | null = null;

  constructor(public text: string) {}
}

describe('SpeechService', () => {
  let spokenUtterances: TestUtterance[];
  let originalSpeechSynthesis: PropertyDescriptor | undefined;
  let synth: {
    cancel: ReturnType<typeof vi.fn>;
    getVoices: ReturnType<typeof vi.fn>;
    speak: ReturnType<typeof vi.fn>;
    speaking: boolean;
    pending: boolean;
  };

  beforeEach(() => {
    originalSpeechSynthesis = Object.getOwnPropertyDescriptor(window, 'speechSynthesis');
    spokenUtterances = [];
    synth = {
      cancel: vi.fn(),
      getVoices: vi.fn().mockReturnValue([]),
      speak: vi.fn((utterance: TestUtterance) => spokenUtterances.push(utterance)),
      speaking: false,
      pending: false,
    };
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: synth,
    });
    vi.stubGlobal('SpeechSynthesisUtterance', TestUtterance);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalSpeechSynthesis) {
      Object.defineProperty(window, 'speechSynthesis', originalSpeechSynthesis);
    } else {
      Reflect.deleteProperty(window, 'speechSynthesis');
    }
  });

  it('speaks with the requested language and a matching available voice', () => {
    const voice: SpeechSynthesisVoice = {
      default: false,
      lang: 'en-US',
      localService: true,
      name: 'Google English',
      voiceURI: 'google-english',
    };
    synth.getVoices.mockReturnValue([voice]);
    synth.speaking = true;

    new SpeechService().speak('Hello', 'en-US');

    expect(synth.cancel).toHaveBeenCalledOnce();
    expect(synth.speak).toHaveBeenCalledOnce();
    expect(spokenUtterances[0]).toMatchObject({
      text: 'Hello',
      lang: 'en-US',
      rate: 0.9,
      pitch: 1,
      voice,
    });
  });

  it('selects the browser default voice when no named preferred voice matches', () => {
    const voice: SpeechSynthesisVoice = {
      default: true,
      lang: 'en-US',
      localService: true,
      name: 'Microsoft David',
      voiceURI: 'microsoft-david',
    };
    synth.getVoices.mockReturnValue([voice]);

    new SpeechService().speak('Hello', 'en-US');

    expect(spokenUtterances[0].voice).toBe(voice);
    expect(synth.cancel).not.toHaveBeenCalled();
  });

  it('uses the browser default voice and warns when no voices are listed', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    new SpeechService().speak('Hello');

    expect(synth.speak).toHaveBeenCalledOnce();
    expect(spokenUtterances[0].voice).toBeNull();
    expect(warn).toHaveBeenCalledWith('No speech voices are listed yet; using the browser default voice.');
  });

  it('reports asynchronous synthesis errors', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    new SpeechService().speak('Hello');
    const event = new Event('error') as SpeechSynthesisErrorEvent;
    Object.defineProperty(event, 'error', { value: 'not-allowed' });

    spokenUtterances[0].onerror?.(event);

    expect(error).toHaveBeenCalledWith('Speech synthesis failed:', {
      text: 'Hello',
      lang: 'en-US',
      voice: 'browser default',
      availableVoices: [],
      userAgent: navigator.userAgent,
      error: 'not-allowed',
    });
  });

  it('does not report expected interruptions when speech is replaced', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    new SpeechService().speak('Hello');
    const event = new Event('error') as SpeechSynthesisErrorEvent;
    Object.defineProperty(event, 'error', { value: 'interrupted' });

    spokenUtterances[0].onerror?.(event);

    expect(error).not.toHaveBeenCalled();
  });

  it('cancels active speech but does nothing when speech is idle', () => {
    const service = new SpeechService();

    service.cancel();
    expect(synth.cancel).not.toHaveBeenCalled();

    synth.speaking = true;
    service.cancel();
    expect(synth.cancel).toHaveBeenCalledOnce();
  });

  it('only cancels speech requested by the matching owner', () => {
    const service = new SpeechService();
    const firstOwner = {};
    const secondOwner = {};
    service.speakWithOwner(firstOwner, 'Hello');
    synth.speaking = true;

    service.cancel(secondOwner);
    expect(synth.cancel).not.toHaveBeenCalled();

    service.cancel(firstOwner);
    expect(synth.cancel).toHaveBeenCalledOnce();
  });
});
