import { useTranslation } from 'react-i18next';
import type { Hint } from '../../game/solver';

type Props = Pick<Hint, 'skill' | 'unit' | 'digits'> & {
  /** Only where to look, without the reason. */
  where?: boolean;
};

/** Puts a step of the solver into words. */
export function StepText({ skill, unit, digits, where }: Props) {
  const { t } = useTranslation();
  const values = {
    digit: digits[0],
    digits: digits.join(', '),
    b: digits[1],
  };
  if (where) {
    if (skill === 'xWing' || skill === 'skyscraper' || skill === 'swordfish')
      return t(`play.where_${unit}s`, values);
    if (skill === 'xyWing' || skill === 'xyzWing') return t('play.where_three');
    if (skill === 'pointing') return t('play.where_box');
    return t(`play.where_${unit ?? 'near'}`);
  }
  if (!skill) return t('play.why_beyond');
  if (skill === 'nakedSingle') return t('play.why_digit', values);
  if (skill === 'hiddenSingle') return t(`play.why_${unit}`, values);
  // These read the same for rows and columns, or have no single unit
  const alike = !unit || skill === 'skyscraper';
  const why = alike ? skill : `${skill}_${unit}`;
  return (
    <>
      <b>{t(`play.skill.${skill}`)}.</b> {t(`play.why_${why}`, values)}
    </>
  );
}
