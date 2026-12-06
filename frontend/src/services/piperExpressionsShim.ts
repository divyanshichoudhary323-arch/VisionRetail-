// The published TTS package omits this optional module; emotion inference is disabled.
export class Expressions {
  expressions: { faceExpressions: undefined } = { faceExpressions: undefined };

  constructor(_options: { ipa: string; duration: number }) {}
}
