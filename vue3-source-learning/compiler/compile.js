// 编译器将源代码翻译为目标代码的过程叫作编译
function compile(template) {
  // 1. 对模版进行词法分析和语法分析，得到模版 AST
  const ast = parse(template)
  // 2. 将模版 AST 转换为 JavaScript AST
  transform(ast)
  // 3. 根据javascript AST 生成 JavaScript 代码
  const code = generate(ast.jsNode)

  return code
}
