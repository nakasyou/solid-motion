import {
  onMount,
  createEffect,
  onCleanup,
  splitProps,
  type JSX,
  type ParentProps,
} from 'solid-js'
import { Dynamic } from 'solid-js/web'
import {
  motionValue,
  type MotionNodeAnimationOptions,
  animateValue,
  styleEffect,
  type MotionValue as MotionValueType,
} from 'motion-dom'

/**
 * Motion Component Props Type
 */
export type MotionComponentProps = ParentProps<
  MotionNodeAnimationOptions & {
    ref?: (el: HTMLElement | SVGElement) => void
  } & JSX.HTMLAttributes<HTMLElement | SVGElement>
>

/**
 * Motion Proxy Component Type
 */
export type MotionProxyComponent<T> = (
  props: T & MotionComponentProps,
) => JSX.Element

/**
 * Motion Proxy Components
 */
export type MotionProxy = {
  [K in keyof JSX.IntrinsicElements]: MotionProxyComponent<
    JSX.IntrinsicElements[K]
  >
}

export const motion = new Proxy(
  {},
  {
    get(_, tagName: string) {
      return function MotionWrapped(props: MotionComponentProps) {
        let ref!: HTMLElement | SVGElement

        // 1. モーション用のプロパティと通常の属性を分離
        const [motionProps, localProps] = splitProps(props, [
          'initial',
          'animate',
          'transition',
          'variants',
          'ref',
        ])

        // 2. プロパティごとの MotionValue を保持するマップ
        const values = new Map<string, MotionValueType>()

        onMount(() => {
          if (!ref) return

          // 3. 全ての対象プロパティを抽出
          const initial = (motionProps.initial as any) || {}
          const animate = (motionProps.animate as any) || {}
          const allKeys = new Set([
            ...Object.keys(initial),
            ...Object.keys(animate),
          ])

          const valuesToBind: Record<string, MotionValueType> = {}

          allKeys.forEach((key) => {
            // initialがあればそれを、なければanimateの値を初期値にする
            const startVal =
              initial[key] !== undefined ? initial[key] : animate[key]
            const mv = motionValue(startVal)

            values.set(key, mv)
            valuesToBind[key] = mv
          })

          // 4. styleEffect で MotionValue と DOM のスタイルを紐付け
          // これにより mv.set(v) するだけで DOM が更新されるようになる
          const stopStyleEffect = styleEffect(ref, valuesToBind)

          // 5. Solid の Effect で animate プロパティの変更を監視
          createEffect(() => {
            const target = (motionProps.animate as any) || {}
            const transition = motionProps.transition || {}

            Object.entries(target).forEach(([key, targetValue]) => {
              const mv = values.get(key)
              if (mv && mv.get() !== targetValue) {
                // 既存のアニメーションを停止して新規開始
                mv.start((resolve) =>
                  animateValue({
                    keyframes: [mv.get(), targetValue as any],
                    ...transition,
                    onUpdate: (v) => mv.set(v),
                    onComplete: resolve,
                  }),
                )
              }
            })
          })

          // クリーンアップ
          onCleanup(() => {
            stopStyleEffect()
            for (const mv of values.values()) {
              mv.stop()
            }
          })
        })

        return (
          <Dynamic
            component={tagName}
            ref={(el: HTMLElement | SVGElement) => {
              ref = el
              motionProps.ref?.(el)
            }}
            {...localProps}
          />
        )
      }
    },
  },
) as MotionProxy
