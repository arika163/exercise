// 复习用，响应式系统基本实现


/**
 * 响应式依赖存储容器
 * bucket（WeakMap）
 *   └── target（原始对象）
 *         └── key（属性名）
 *               └── deps（Set<effectFn> 称为这个 key 的依赖集合）
 */
const bucket = new WeakMap() // 弱引用，不阻止垃圾回收

// 用一个全局变量存储当前激活的 effect 函数
let activeEffect

// effect 栈
const effectStack = []

// 注册副作用函数
function effect(fn, options = {}) {
  const effectFn = () => {
    cleanup(effectFn)
    // 当调用 effect 注册副作用函数时，将副作用函数赋值给 activeEffect
    activeEffect = effectFn
    // 在调用副作用函数之前将当前副作用函数压入栈中
    effectStack.push(effectFn)
    fn()
    // 在当前副作用函数执行完毕后，将当前副作用函数弹出栈，并把
    // activeEffect 还原为之前的值
    effectStack.pop()
    activeEffect = effectStack[effectStack.length - 1]
  }
  // 将 options 挂载到 effectFn 上
  effectFn.options = options
  // activeEffect.deps 用来存储所有与该副作用函数相关的依赖集合
  effectFn.deps = []
  // 执行副作用函数
  effectFn()
}

function cleanup(effectFn) {
  // 遍历 effectFn.deps 数组
  for (let i = 0; i < effectFn.deps.length; i++) {
    // deps 是依赖集合
    const deps = effectFn.deps[i]
    // 将effectFn 从依赖集合中移除
    deps.delete(effectFn)
  }
  // 最后需要重置 effectFn.deps 数组
  effectFn.deps.length = 0
}

// 创建一个响应式对象
function createReactive(obj) {
  return new Proxy(obj, {
    // 拦截读取操作
    get(target, key) {
      // 将副作用函数收集在桶中
      track(target, key) 
      return target[key]
    },
    // 拦截设置操作
    set(target, key, newVal) {
      // 设置属性值
      target[key] = newVal
      // 取出关联的副作用函数并执行
      trigger(target, key)
    }
  })
}

// 在读取数据时，建立“属性 → 副作用函数”的依赖关系
function track(target, key) {
  // 没有 activeEffect 直接return
  if (!activeEffect) return
  
  let depsMap = bucket.get(target)
  if (!depsMap) {
    bucket.set(target, (depsMap = new Map()))
  }
  let deps = depsMap.get(key)
  if (!deps) {
    depsMap.set(key, (deps = new Set()))
  }

  // 把当前激活的副作用函数添加到依赖集合 deps 中
  deps.add(activeEffect)

  // deps 就是一个与当前副作用函数存在联系的依赖集合
  // 将其添加到 activeEffect.deps 数组中
  activeEffect.deps.push(deps)
}

// 在数据发生变化时，找到相关副作用函数并执行
function trigger(target, key, type, newVal) {
  // 根据 target + key 获取 Set<effectFn>
  const depsMap = bucket.get(target)
  if (!depsMap) return
  const effects = depsMap.get(key)

  const effectsToRun = new Set(effects)
  effects && effects.forEach(effectFn => {
    // 如果 trigger 触发执行的副作用函数与当前正在执行的
    // 副作用函数相同，则不触发执行（避免无限递归）
    if (effectFn !== activeEffect) {
      effectsToRun.add(effectFn)
    }
  })
  
  // 执行副作用函数时，要看是否存在调度器
  // 如果存在调度器，应该使用调度器来执行
  effectsToRun.forEach((effectFn) => {
    // 如果一个副作用函数存在调度器，则调用该调度器，并将副作用函数作为参数传递
    if (effectFn.options.scheduler) {
      effectFn.options.scheduler(effectFn)
    } else {
      // 否则直接执行副作用函数
      effectFn()
    }
  })
}

